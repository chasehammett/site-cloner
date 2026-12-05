export default function Home() {
  return (
    <main style={{ fontFamily: "system-ui, sans-serif", padding: "4rem 1.5rem", maxWidth: 640, margin: "0 auto", lineHeight: 1.6 }}>
      <h1 style={{ fontSize: "1.5rem" }}>Nothing rebuilt yet</h1>
      <p>
        Run <code>npm run capture -- https://your-site.com</code>, then ask your agent to <code>/rebuild https://your-site.com</code>. See
        docs/workflow.md.
      </p>
    </main>
  );
}
