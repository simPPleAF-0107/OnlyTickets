import Link from "next/link";
import Logo from "@/components/shared/Logo";

const FOOTER_LINKS = {
  Discover: [
    { label: "Movies", href: "/movies" },
    { label: "Sports", href: "/sports" },
    { label: "Theatre", href: "/theatre" },
    { label: "Concerts", href: "/concerts" },
    { label: "Events", href: "/events" },
  ],
  Company: [
    { label: "About", href: "/about" },
    { label: "Careers", href: "/careers" },
    { label: "Blog", href: "/blog" },
    { label: "Contact", href: "/contact" },
  ],
  Support: [
    { label: "Help Center", href: "/help" },
    { label: "Terms of Service", href: "/terms" },
    { label: "Privacy Policy", href: "/privacy" },
    { label: "Refund Policy", href: "/refunds" },
  ],
};

export default function Footer() {
  return (
    <footer className="border-t border-border-subtle bg-bg-surface">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-10">
          {/* Brand */}
          <div className="col-span-2 md:col-span-1">
            <Logo />
            <p className="mt-4 text-sm text-text-secondary leading-relaxed">
              Experience your seat before you book it. Immersive 3D event discovery.
            </p>
          </div>

          {/* Links */}
          {Object.entries(FOOTER_LINKS).map(([title, links]) => (
            <div key={title}>
              <h3 className="text-sm font-semibold text-text-primary mb-4 font-[var(--font-display)]">{title}</h3>
              <ul className="space-y-3">
                {links.map((link) => (
                  <li key={link.href}>
                    <Link href={link.href} className="text-sm text-text-tertiary hover:text-text-primary transition-colors">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Bottom */}
        <div className="mt-12 pt-8 border-t border-border-subtle flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-sm text-text-tertiary">
            © 2026 VENU. All rights reserved.
          </p>
          <div className="flex items-center gap-4 text-text-tertiary">
            <span className="text-xs">Made with precision in India</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
