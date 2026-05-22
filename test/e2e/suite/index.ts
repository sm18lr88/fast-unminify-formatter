import path from "node:path";

import Mocha from "mocha";

export function run(): Promise<void> {
  const mocha = new Mocha({
    color: true,
    timeout: 30000,
    ui: "tdd"
  });

  mocha.addFile(path.resolve(__dirname, "unminify.e2e.js"));

  return new Promise((resolve, reject) => {
    mocha.run((failures) => {
      if (failures > 0) {
        reject(new Error(`${failures} e2e test(s) failed.`));
        return;
      }

      resolve();
    });
  });
}
