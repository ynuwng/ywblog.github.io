export function Footer() {
  const year = new Date().getFullYear();
  return (
    <footer className="site-footer">
      <div className="site-footer-inner">
        <p className="copy">
          © {year} Yuan Wang
        </p>
      </div>
    </footer>
  );
}
