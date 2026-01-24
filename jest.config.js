module.exports = {
  moduleFileExtensions: ["js", "json", "ts"],
  rootDir: "src",
  testRegex: ".*\\.spec\\.ts$",
  transform: {
    "^.+\\.(t|j)s$": "ts-jest",
  },
  collectCoverageFrom: ["**/*.(t|j)s"],
  coverageDirectory: "../coverage",
  testEnvironment: "node",
  moduleNameMapper: {
    // Map src/ paths to rootDir
    "^src/(.*)$": "<rootDir>/$1",
    // Support @ path alias used across the codebase
    "^@/(.*)$": "<rootDir>/$1",
  },
  // Ignore the generated Prisma folder during test collection
  testPathIgnorePatterns: ["/node_modules/", "/generated/"],
};
