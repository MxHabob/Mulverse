export default {
  strategy: ["cookie", "baseLocale"],
  routeStrategies: [
    { match: "/api/:path(.*)?", exclude: true },
    { match: "/robots.txt", exclude: true },
    { match: "/sitemap.xml", exclude: true },
    { match: "/portfolio/:path(.*)?", exclude: true },
    { match: "/brand/:path(.*)?", exclude: true },
  ],
  trailingSlash: "never",
};
