import { Link } from 'react-router-dom'
import { BookOpen, Facebook, Twitter, Instagram } from 'lucide-react'

/**
 * layout/Footer — brand blurb, quick links, social icons, copyright.
 */
export default function Footer() {
  return (
    <footer className="border-t bg-card">
      <div className="container grid gap-8 py-10 sm:grid-cols-3">
        <div>
          <div className="flex items-center gap-2 font-bold text-primary">
            <BookOpen className="h-5 w-5" />
            <span>বই ভাণ্ডার</span>
          </div>
          <p className="mt-2 text-sm text-muted-foreground">
            Your online bookstore for Bengali &amp; world literature — discover, read, and support local authors.
          </p>
        </div>

        <div>
          <h3 className="mb-2 text-sm font-semibold">Quick Links</h3>
          <ul className="space-y-1 text-sm text-muted-foreground">
            <li><Link to="/home" className="hover:text-primary">Home</Link></li>
            <li><Link to="/catalog" className="hover:text-primary">Catalog</Link></li>
            <li><Link to="/chat" className="hover:text-primary">AI Chat</Link></li>
            <li><Link to="/dashboard" className="hover:text-primary">Dashboard</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="mb-2 text-sm font-semibold">Follow Us</h3>
          <div className="flex gap-3 text-muted-foreground">
            <a href="#" aria-label="Facebook" className="hover:text-primary"><Facebook className="h-5 w-5" /></a>
            <a href="#" aria-label="Twitter" className="hover:text-primary"><Twitter className="h-5 w-5" /></a>
            <a href="#" aria-label="Instagram" className="hover:text-primary"><Instagram className="h-5 w-5" /></a>
          </div>
        </div>
      </div>
      <div className="border-t py-4 text-center text-xs text-muted-foreground">
        © {new Date().getFullYear()} Boi Vandar. All rights reserved.
      </div>
    </footer>
  )
}
