export default function (eleventyConfig) {
  // Copy these files to the output untouched
  eleventyConfig.addPassthroughCopy("src/css");
  eleventyConfig.addPassthroughCopy({ "src/_headers": "_headers" });

  // Every page uses the base layout unless it says otherwise
  eleventyConfig.addGlobalData("layout", "layouts/base.njk");

  // Date helpers for <time> elements
  eleventyConfig.addFilter("isoDate", (d) => d.toISOString().slice(0, 10));
  eleventyConfig.addFilter("readableDate", (d) =>
    d.toLocaleDateString("en-CA", {
      year: "numeric",
      month: "long",
      day: "numeric",
      timeZone: "UTC",
    })
  );

  return {
    dir: { input: "src", output: "_site" },
  };
}
