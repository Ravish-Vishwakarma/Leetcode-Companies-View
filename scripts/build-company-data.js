const fs = require("node:fs/promises");
const path = require("node:path");

const repository = "liquidslr/leetcode-company-wise-problems";
const branch = "main";
const concurrency = 12;

function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = "";
  let quoted = false;

  for (let index = 0; index < text.length; index += 1) {
    const character = text[index];

    if (quoted) {
      if (character === '"' && text[index + 1] === '"') {
        field += '"';
        index += 1;
      } else if (character === '"') {
        quoted = false;
      } else {
        field += character;
      }
    } else if (character === '"' && field.length === 0) {
      quoted = true;
    } else if (character === ",") {
      row.push(field);
      field = "";
    } else if (character === "\n" || character === "\r") {
      if (character === "\r" && text[index + 1] === "\n") {
        index += 1;
      }
      row.push(field);
      if (row.some((value) => value.length > 0)) {
        rows.push(row);
      }
      row = [];
      field = "";
    } else {
      field += character;
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  return rows;
}

async function fetchText(url) {
  const response = await fetch(url, {
    headers: { "User-Agent": "leetcode-company-view-extension" }
  });
  if (!response.ok) {
    throw new Error(`Request failed (${response.status}): ${url}`);
  }
  return response.text();
}

async function main() {
  const treeUrl = `https://api.github.com/repos/${repository}/git/trees/${branch}?recursive=1`;
  const tree = JSON.parse(await fetchText(treeUrl));
  if (tree.truncated) {
    throw new Error("The GitHub repository tree was truncated; no dataset was generated.");
  }

  const csvPaths = tree.tree
    .filter((entry) => /(^|\/)5\. All\.csv$/.test(entry.path))
    .map((entry) => entry.path);
  if (csvPaths.length === 0) {
    throw new Error("No company All.csv files were found in the source repository.");
  }

  const problems = new Map();
  let nextPathIndex = 0;
  const workers = Array.from({ length: Math.min(concurrency, csvPaths.length) }, async () => {
    while (nextPathIndex < csvPaths.length) {
      const filePath = csvPaths[nextPathIndex];
      nextPathIndex += 1;

      const rawPath = filePath.split("/").map(encodeURIComponent).join("/");
      const csv = await fetchText(
        `https://raw.githubusercontent.com/${repository}/${branch}/${rawPath}`
      );
      const [header, ...records] = parseCsv(csv);
      const columns = new Map(header.map((name, index) => [name.trim(), index]));
      const requiredColumns = ["Difficulty", "Title", "Frequency", "Link"];
      if (requiredColumns.some((name) => !columns.has(name))) {
        throw new Error(`Unexpected CSV columns in ${filePath}`);
      }
      const company = filePath.slice(0, filePath.lastIndexOf("/"));

      for (const record of records) {
        const get = (name) => (record[columns.get(name)] || "").trim();
        const link = get("Link");
        const slug = link.match(/\/problems\/([^/?#]+)/i)?.[1];
        if (!slug) {
          continue;
        }

        const frequency = Number.parseFloat(get("Frequency"));
        let problem = problems.get(slug);
        if (!problem) {
          problem = {
            title: get("Title"),
            difficulty: get("Difficulty").toLowerCase(),
            link: `https://leetcode.com/problems/${slug}/`,
            topics: columns.has("Topics")
              ? get("Topics").split(",").map((topic) => topic.trim()).filter(Boolean)
              : [],
            companies: new Map()
          };
          problems.set(slug, problem);
        }

        const existingFrequency = problem.companies.get(company);
        if (existingFrequency === undefined || frequency > existingFrequency) {
          problem.companies.set(company, Number.isFinite(frequency) ? frequency : 0);
        }
      }
    }
  });
  await Promise.all(workers);

  const output = Object.fromEntries(
    [...problems.entries()]
      .sort(([slugA], [slugB]) => slugA.localeCompare(slugB))
      .map(([slug, problem]) => [
        slug,
        {
          ...problem,
          companies: [...problem.companies.entries()]
            .sort(([nameA, frequencyA], [nameB, frequencyB]) =>
              frequencyB - frequencyA || nameA.localeCompare(nameB)
            )
            .map(([name, frequency]) => ({ name, frequency }))
        }
      ])
  );
  const outputPath = path.join(__dirname, "..", "data", "company-problems.json");
  await fs.mkdir(path.dirname(outputPath), { recursive: true });
  await fs.writeFile(outputPath, `${JSON.stringify(output)}\n`, "utf8");

  console.log(`Generated ${Object.keys(output).length} problems from ${csvPaths.length} companies.`);
  console.log(`Wrote ${outputPath}`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
