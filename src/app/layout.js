import "./globals.css";

export const metadata = {
  title: "EC2 Learn | Next.js + Node.js Connectivity Lab",
  description: "Test health checks, CORS, and EC2-to-EC2 networking",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
