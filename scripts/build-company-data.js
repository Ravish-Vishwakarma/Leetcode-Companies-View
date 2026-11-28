const fs = require("node:fs/promises");
const path = require("node:path");
const { fetchLatestCompanyData } = require("../shared/company-data.js");

async function main() {
  const { data, companyCount } = await fetchLatestCompanyData({
    onProgress({ phase, completed, total }) {
      if (phase === "discovered") {
        console.log(`Found ${total} company data files.`);
      } else {
        console.log(`Downloaded ${completed} of ${total} company data files.`);
      }
    }
  });
  const outputPath = path.join(__dirname, "..", "data", "company-problems.json");
  await fs.mkdir(path.dirname(outputPath), { recursive: true });
  await fs.writeFile(outputPath, `${JSON.stringify(data)}\n`, "utf8");

  console.log(`Generated ${Object.keys(data).length} problems from ${companyCount} companies.`);
  console.log(`Wrote ${outputPath}`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
