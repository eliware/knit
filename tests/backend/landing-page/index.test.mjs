import __knitModule0 from "../../../src/backend/landing-page/index.mjs";
const { renderLandingPage } = __knitModule0;
test("renders the service landing page with its version", () => {
  const html = renderLandingPage("15.0.1");
  expect(html).toContain("<title>@eliware/knit · Deployment history</title>");
  expect(html).toContain("Running @eliware/knit 15.0.1");
  expect(html).toContain('href="/health"');
});
test("escapes version text before it enters the page", () => {
  const html = renderLandingPage(`<x a="&'">`);
  expect(html).toContain("Running @eliware/knit &lt;x a=&quot;&amp;&#39;&quot;&gt;");
  expect(html).not.toContain(`<x a=`);
});
