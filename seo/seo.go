package seo

import (
	"html/template"

	"github.com/salmanfaris22/nexgo/v2/pkg/seo"
)

// SiteConfig — site-wide SEO defaults for all pages.
var SiteConfig = seo.SiteConfig{
	SiteName:       "Salman Faris — Full Stack Developer",
	SiteURL:        "https://salmanfaris.dev",
	TitleTemplate:  "%s | Salman Faris",
	DefaultOGImage: "https://salmanfaris.dev/static/images/og-default.png",
	TwitterSite:    "@salmanfaris",
	DefaultLocale:  "en_US",
	Language:       "en",
	FaviconURL:     "/static/images/favicon.ico",
	ThemeColor:     "#007acc",
	Author:         "Salman Faris",
}

// HomeMeta — full profile meta for the portfolio homepage.
func HomeMeta() seo.Meta {
	return seo.Meta{
		Title:       "Salman Faris — Full Stack Developer | Go Specialist",
		Description: "Full Stack Developer specializing in Go (Golang). Building high-performance, scalable applications with clean architecture. View my portfolio, projects, and experience.",
		Canonical:   SiteConfig.SiteURL + "/",
		OGType:      "profile",
		OGImage:     SiteConfig.DefaultOGImage,
		OGSiteName:  SiteConfig.SiteName,
		Locale:      "en_US",
		TwitterCard: "summary_large_image",
		TwitterSite: SiteConfig.TwitterSite,
		Keywords: []string{
			"salman faris", "full stack developer", "golang developer",
			"go developer", "web developer", "portfolio", "software engineer",
			"backend developer", "react developer", "system architect",
			"india developer", "nexgo", "microservices", "kubernetes",
		},
		Author: SiteConfig.Author,
	}
}

// RenderHomeMetaTags — renders the full meta tag HTML for the homepage.
func RenderHomeMetaTags() template.HTML {
	return seo.RenderMetaTags(HomeMeta(), SiteConfig)
}

// PersonSchema — JSON-LD Person structured data.
func PersonSchema() template.HTML {
	return seo.JSONLD(map[string]interface{}{
		"@context":   "https://schema.org",
		"@type":      "Person",
		"name":       "Salman Faris",
		"url":        SiteConfig.SiteURL,
		"email":      "salmanfariskalm@gmail.com",
		"telephone":  "+99618219977",
		"jobTitle":   "Full Stack Developer",
		"knowsAbout": []string{"Go", "Golang", "React", "TypeScript", "Docker", "Kubernetes", "AWS", "PostgreSQL", "Redis", "gRPC", "Microservices"},
		"sameAs": []string{
			"https://github.com/salmanfaris22",
			"https://instagram.com/salmanfaris",
			SiteConfig.SiteURL,
		},
	})
}

// WebsiteSchemaTag — JSON-LD WebSite with sitelinks search.
func WebsiteSchemaTag() template.HTML {
	return seo.WebSiteSchema(SiteConfig.SiteName, SiteConfig.SiteURL, SiteConfig.SiteURL+"/search?q=")
}

// OrganizationSchemaTag — JSON-LD Organization.
func OrganizationSchemaTag() template.HTML {
	return seo.OrganizationSchema(
		"Salman Faris", SiteConfig.SiteURL,
		SiteConfig.SiteURL+"/static/images/logo.png",
		[]string{"https://github.com/salmanfaris22", "https://instagram.com/salmanfaris"},
	)
}

// FAQSchemaTag — JSON-LD FAQPage.
func FAQSchemaTag() template.HTML {
	return seo.FAQSchema([]seo.FAQItem{
		{Question: "Who is Salman Faris?", Answer: "Salman Faris is a Full Stack Developer specializing in Go (Golang), building high-performance scalable applications."},
		{Question: "What technologies does Salman use?", Answer: "Go, React, TypeScript, Docker, Kubernetes, AWS, PostgreSQL, Redis, gRPC, and more."},
		{Question: "Is Salman available for hire?", Answer: "Yes! Salman is open to new opportunities. Contact via email at salmanfariskalm@gmail.com or phone +99618219977."},
		{Question: "What is NexGo?", Answer: "NexGo is a Next.js-inspired web framework built with Go by Salman Faris, featuring file-based routing, SSR, SSG, islands architecture, and 200k+ req/sec performance."},
		{Question: "Where can I see Salman's projects?", Answer: "Visit salmanfaris.dev to see all projects, or check github.com/salmanfaris22 for open source contributions."},
	})
}

// BreadcrumbSchemaTag — JSON-LD Breadcrumb for a path.
func BreadcrumbSchemaTag(path string) template.HTML {
	items := seo.AutoBreadcrumbs(SiteConfig.SiteURL, path)
	return seo.BreadcrumbSchema(items)
}

// RSSFeed — RSS 2.0 XML feed.
func RSSFeed() ([]byte, error) {
	return seo.RenderRSS(seo.Feed{
		Title:       "Salman Faris — Full Stack Developer",
		Link:        SiteConfig.SiteURL,
		Description: "Portfolio, projects, and updates from Salman Faris — a Full Stack Developer specializing in Go.",
		Language:    "en",
		Items: []seo.FeedItem{
			{Title: "NexGo Framework", Link: SiteConfig.SiteURL + "/#projects", Description: "A Next.js-inspired Go web framework with file-based routing, SSR, SSG, islands architecture, and 200k+ req/sec.", Author: "Salman Faris", Categories: []string{"Go", "Framework", "Open Source"}},
			{Title: "GoAPI Gateway", Link: SiteConfig.SiteURL + "/#projects", Description: "High-performance API gateway built in Go with rate limiting, JWT auth, and real-time monitoring.", Author: "Salman Faris", Categories: []string{"Go", "API", "Microservices"}},
			{Title: "AuthForge", Link: SiteConfig.SiteURL + "/#projects", Description: "Zero-dependency authentication library for Go with JWT, OAuth2, session management, and RBAC.", Author: "Salman Faris", Categories: []string{"Go", "Security", "Authentication"}},
		},
	})
}

// RobotsTxtContent — robots.txt content.
func RobotsTxtContent() string {
	return seo.RobotsTxt([]string{"/"}, []string{"/api/", "/_nexgo/"}, SiteConfig.SiteURL+"/sitemap.xml")
}

// SitemapXML — sitemap XML.
func SitemapXML() ([]byte, error) {
	entries := seo.AutoSitemap(SiteConfig.SiteURL, []string{"/"}, 1.0)
	return seo.RenderSitemap(entries)
}

// SlugifyText — SEO-friendly slug.
func SlugifyText(text string) string {
	return seo.Slugify(text)
}

func init() {
	// SEO functions are exported and called from main.go
	// via srv.RegisterRoute() which properly binds to the HTTP server.
	//
	// Available endpoints to register:
	//   RSSFeed()          → /rss.xml
	//   SitemapXML()       → /sitemap.xml
	//   RobotsTxtContent() → /robots.txt
}
