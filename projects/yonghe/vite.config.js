import { viteSingleFile } from "vite-plugin-singlefile";
import { readFileSync } from "node:fs";
export default {
  base: "./",
  server: { fs: { allow: [".", "../../data"] } },
  plugins: [
    viteSingleFile(),
    {
      name: "three-attribution",
      transformIndexHtml: {
        order: "post",
        handler: (html) =>
          html +
          "\n<!--\n" +
          readFileSync("node_modules/three/LICENSE", "utf8") +
          "-->\n",
      },
    },
  ],
  build: { target: "es2020", emptyOutDir: false },
};
