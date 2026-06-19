const rollRegex = /^Client\s+([^:]+?)\s+rolled\s+(\d+d\d+(?:\s*[+-]\s*\d+)?):\s*(?:\[([\d,\s*]+)\]|(\d+))/;

const testCases = [
  {
    input: "Client Alice rolled 2d6: [4, 5]",
    expectedMatch: true,
    expectedName: "Alice",
    expectedNotation: "2d6",
    expectedResults: [4, 5]
  },
  {
    input: "Client Bob rolled 1d20+2: [15]",
    expectedMatch: true,
    expectedName: "Bob",
    expectedNotation: "1d20+2",
    expectedResults: [15]
  },
  {
    input: "Client Charlie rolled 1d100: 42",
    expectedMatch: true,
    expectedName: "Charlie",
    expectedNotation: "1d100",
    expectedResults: [42]
  },
  {
    input: "Client Dave rolled 2d8 - 1: [8, 3]",
    expectedMatch: true,
    expectedName: "Dave",
    expectedNotation: "2d8 - 1",
    expectedResults: [8, 3]
  },
  {
    // Spoof attempt: Not starting with "Client" (e.g. general chat message mentioning "Client X rolled ...")
    input: "Hey, check this: Client Alice rolled 2d6: [4, 5]",
    expectedMatch: false
  },
  {
    // Spoof attempt: Incorrect structure
    input: "Client rolled 2d6: [4, 5]",
    expectedMatch: false
  }
];

let failed = 0;
for (const tc of testCases) {
  const match = tc.input.match(rollRegex);
  if (tc.expectedMatch) {
    if (!match) {
      console.error(`FAIL: Expected match for "${tc.input}" but got null`);
      failed++;
      continue;
    }
    const name = match[1];
    const notation = match[2];
    let results = [];
    if (match[3]) {
      results = match[3].split(',').map(n => parseInt(n.trim(), 10)).filter(n => !isNaN(n));
    } else if (match[4]) {
      results = [parseInt(match[4], 10)];
    }
    
    const notationClean = notation.replace(/\s+/g, '');
    const expectedNotationClean = tc.expectedNotation.replace(/\s+/g, '');

    if (name !== tc.expectedName) {
      console.error(`FAIL: Expected name "${tc.expectedName}", got "${name}"`);
      failed++;
    } else if (notationClean !== expectedNotationClean) {
      console.error(`FAIL: Expected notation "${expectedNotationClean}", got "${notationClean}"`);
      failed++;
    } else if (JSON.stringify(results) !== JSON.stringify(tc.expectedResults)) {
      console.error(`FAIL: Expected results ${JSON.stringify(tc.expectedResults)}, got ${JSON.stringify(results)}`);
      failed++;
    } else {
      console.log(`PASS: "${tc.input}" parsed correctly to Name: ${name}, Notation: ${notation}, Results: ${JSON.stringify(results)}`);
    }
  } else {
    if (match) {
      console.error(`FAIL: Expected NO match for "${tc.input}" but it matched: ${match[0]}`);
      failed++;
    } else {
      console.log(`PASS: "${tc.input}" correctly did not match (spoof prevention)`);
    }
  }
}

if (failed === 0) {
  console.log("All regex tests passed!");
} else {
  console.error(`${failed} tests failed!`);
  process.exit(1);
}
