module.exports = {
  root: true,
  parserOptions: {
    project: ["./tsconfig.json"],
    tsconfigRootDir: __dirname,
  },
  extends: ["standard-with-typescript"],
  ignorePatterns: ["dist", "node_modules"],
  rules: {
    "@typescript-eslint/no-misused-promises": "off",
  },
};
