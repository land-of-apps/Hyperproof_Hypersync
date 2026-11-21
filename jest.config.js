/** Jest settings so the existing *.test.ts files run (added for the AppMap analysis). */
module.exports = {
  testEnvironment: "node",
  roots: ["<rootDir>/src"],
  transform: { "^.+\\.ts$": ["ts-jest", { diagnostics: false }] },
  moduleNameMapper: {
    "^@hyperproof/hypersync-sdk(/lib)?$": "<rootDir>/src",
    "^@hyperproof/(integration-sdk|hypersync-models)/src(.*)$": "@hyperproof/$1/lib$2"
  }
};
