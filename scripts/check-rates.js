'use strict';

const fs = require('node:fs');

const file = 'rates/residential.json';
const rates = JSON.parse(fs.readFileSync(file, 'utf8'));
const errors = [];

if (!/^\d{4}-\d{2}-\d{2}$/.test(rates.effective || '')) {
  errors.push('effective must be a YYYY-MM-DD date');
}
if (!(rates.baseChargeUsd > 0)) {
  errors.push('baseChargeUsd must be greater than 0');
}

const tiers = rates.tiers || [];
if (tiers.length === 0) {
  errors.push('at least one tier is required');
}

tiers.forEach((tier, index) => {
  const n = index + 1;
  const isLast = index === tiers.length - 1;
  if (!(tier.perThousandUsd > 0)) {
    errors.push(`tier ${n}: perThousandUsd must be greater than 0`);
  }
  if (isLast && tier.upToGallons !== null) {
    errors.push(`tier ${n}: the last tier must have upToGallons null (no upper limit)`);
  }
  if (!isLast && !(tier.upToGallons > 0)) {
    errors.push(`tier ${n}: upToGallons must be a positive number`);
  }
  if (index > 0) {
    const prev = tiers[index - 1];
    if (!isLast && tier.upToGallons <= prev.upToGallons) {
      errors.push(`tier ${n}: upToGallons must be higher than tier ${index}`);
    }
    if (tier.perThousandUsd < prev.perThousandUsd) {
      errors.push(`tier ${n}: price ${tier.perThousandUsd} is lower than tier ${index} price ${prev.perThousandUsd} (conservation pricing requires rising tiers)`);
    }
  }
});

if (errors.length > 0) {
  console.error(`${file}: ${errors.length} problem(s) found`);
  errors.forEach((error) => console.error(`- ${error}`));
  process.exit(1);
}

console.log(`${file}: OK (${tiers.length} tiers, effective ${rates.effective})`);
