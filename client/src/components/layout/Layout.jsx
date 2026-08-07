import Header from './Header'
import Footer from './Footer'

/**
 * Standard page shell: Header + main content + Footer.
 */
export default function Layout({ children }) {
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1">{children}</main>
      <Footer />
    </div>
  )
}
