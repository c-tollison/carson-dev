resource "aws_cloudfront_origin_access_control" "s3" {
    name                              = "S3OAC"
    description                       = "Origin Access Control for S3"
    origin_access_control_origin_type = "s3"
    signing_behavior                  = "always"
    signing_protocol                  = "sigv4"
}

# Amazon's own policy. It follows the cache-control headers set at deploy.
data "aws_cloudfront_cache_policy" "optimized" {
    name = "Managed-CachingOptimized"
}

# The site is on CloudFront's Free plan, which never bills for extra traffic.
# The plan needs a firewall and pays for it. It allows up to five rules.
# It also serves from every location, so the distribution sets no price class.
resource "aws_wafv2_web_acl" "main" {
    name  = "${var.project_name}-firewall"
    scope = "CLOUDFRONT"

    default_action {
        allow {}
    }

    rule {
        name     = "too-many-requests"
        priority = 0

        action {
            block {}
        }

        # Per IP address, every five minutes. One visit is about 20 requests.
        statement {
            rate_based_statement {
                limit              = 2000
                aggregate_key_type = "IP"
            }
        }

        visibility_config {
            cloudwatch_metrics_enabled = true
            metric_name                = "too-many-requests"
            sampled_requests_enabled   = true
        }
    }

    rule {
        name     = "known-bad-addresses"
        priority = 1

        override_action {
            none {}
        }

        statement {
            managed_rule_group_statement {
                name        = "AWSManagedRulesAmazonIpReputationList"
                vendor_name = "AWS"
            }
        }

        visibility_config {
            cloudwatch_metrics_enabled = true
            metric_name                = "known-bad-addresses"
            sampled_requests_enabled   = true
        }
    }

    visibility_config {
        cloudwatch_metrics_enabled = true
        metric_name                = "firewall"
        sampled_requests_enabled   = true
    }
}

resource "aws_cloudfront_distribution" "main" {
    origin {
        domain_name               = var.main_bucket_regional_domain_name
        origin_id                 = "S3-${var.domain_name}"
        origin_access_control_id  = aws_cloudfront_origin_access_control.s3.id
    }

    enabled             = true
    is_ipv6_enabled     = true
    web_acl_id          = aws_wafv2_web_acl.main.arn
    default_root_object = "index.html"

    aliases = [
        var.domain_name,
        "www.${var.domain_name}",
    ]

    custom_error_response {
        error_code         = 404
        response_page_path = "/404.html"
        response_code      = 404
    }

    # S3 answers 403, not 404, when a file does not exist.
    custom_error_response {
        error_code         = 403
        response_page_path = "/404.html"
        response_code      = 404
    }

    default_cache_behavior {
        target_origin_id       = "S3-${var.domain_name}"
        viewer_protocol_policy = "redirect-to-https"
        allowed_methods        = ["GET", "HEAD"]
        cached_methods         = ["GET", "HEAD"]
        compress               = true

        cache_policy_id        = data.aws_cloudfront_cache_policy.optimized.id

        function_association {
            event_type   = "viewer-request"
            function_arn = aws_cloudfront_function.redirect_www.arn
        }
    }

    viewer_certificate {
        acm_certificate_arn            = var.certificate_arn
        ssl_support_method             = "sni-only"
        minimum_protocol_version        = "TLSv1.2_2021"
    }

    restrictions {
        geo_restriction {
            restriction_type = "none"
        }
    }

    tags = {
        Name = "${var.project_name}-cloudfront"
    }
}

resource "aws_cloudfront_function" "redirect_www" {
    name    = "redirect-www-to-root"
    runtime = "cloudfront-js-2.0"
    code    = file("${path.module}/function.js")
    publish = true
}
