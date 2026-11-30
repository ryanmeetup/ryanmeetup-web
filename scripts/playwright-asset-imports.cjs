// Next's bundler turns `import image from "./picture.png"` into a static image
// object. Playwright compiles only scripts, so a spec that renders a component
// importing an image (the UI kit's NameTagSticker, for one) would otherwise
// try to parse the PNG as JavaScript and fail before any test runs. Give image
// imports the same shape Next produces instead. Playwright loads the config
// in every worker, so requiring this from the config covers all of them.
const path = require("node:path");

const imageExtensions = [
  ".png",
  ".jpg",
  ".jpeg",
  ".gif",
  ".webp",
  ".avif",
  ".svg",
];

for (const extension of imageExtensions) {
  require.extensions[extension] = (module, filename) => {
    module.exports = {
      __esModule: true,
      default: { src: `/${path.basename(filename)}`, width: 1, height: 1 },
    };
  };
}
