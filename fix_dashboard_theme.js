const fs = require('fs');
const path = require('path');

const filePath = path.join(__dirname, 'client', 'src', 'pages', 'DashboardPage.jsx');
let content = fs.readFileSync(filePath, 'utf8');

// 1. Search ⌘K badge
content = content.replace(
  'text-[10px] text-slate-500 bg-slate-800 px-1.5 py-0.5 rounded font-mono bg-slate-100',
  'text-[10px] text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded font-mono'
);

// 2. Needs Attention Buttons
content = content.replace(
  'className="px-4 py-1 text-xs font-bold text-white bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-900 dark:text-white border border-slate-300 dark:border-slate-700 rounded-lg transition"',
  'className="px-4 py-1 text-xs font-bold text-slate-900 dark:text-white bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-300 dark:border-slate-700 rounded-lg transition"'
);

content = content.replace(
  'className="px-3 py-1 text-xs font-bold text-slate-300 hover:text-white bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-900 dark:text-white border border-slate-300 dark:border-slate-700 rounded-lg transition"',
  'className="px-3 py-1 text-xs font-bold text-slate-900 dark:text-white bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-300 dark:border-slate-700 rounded-lg transition"'
);

// 3. Quick Filter Chips
content = content.replace(
  "activeFilterChip === chip.id\n                  ? 'bg-slate-800 text-white border-slate-700 bg-slate-200 text-slate-900 border-slate-300'\n                  : 'bg-white dark:bg-[#111319] text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-800 hover:text-slate-900 dark:hover:text-white'",
  "activeFilterChip === chip.id\n                  ? 'bg-slate-900 text-white border-slate-900 dark:bg-white dark:text-slate-900 dark:border-white shadow-sm'\n                  : 'bg-white dark:bg-[#111319] text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-800 hover:text-slate-900 dark:hover:text-white'"
);

// 4. Progress bar tracks: bg-slate-800 -> bg-slate-200 dark:bg-slate-800
content = content.replace(/className="w-full h-1 bg-slate-800 rounded-full overflow-hidden"/g, 'className="w-full h-1 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden"');

// 5. Company avatar badges in cards: bg-slate-800 text-slate-300 -> bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300
content = content.replace(/bg-slate-800 text-\[10px\] font-bold flex items-center justify-center text-slate-300/g, 'bg-slate-200 dark:bg-slate-800 text-[10px] font-bold flex items-center justify-center text-slate-700 dark:text-slate-300');

// 6. Up next Calendar button
content = content.replace(
  'className="px-2.5 py-1 text-xs font-semibold rounded-lg bg-[#0d0e13] border border-slate-800 text-slate-300 hover:text-white transition bg-slate-100 border-slate-300 text-slate-800"',
  'className="px-2.5 py-1 text-xs font-semibold rounded-lg bg-slate-100 dark:bg-[#0d0e13] border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition"'
);

// 7. Timeline line
content = content.replace(
  'before:bg-slate-800 before:bg-slate-200 dark:before:bg-slate-800',
  'before:bg-slate-200 dark:before:bg-slate-800'
);

// 8. Bottom sync pill
content = content.replace(
  'className="flex items-center justify-between p-3 rounded-xl bg-[#0d0e13] border border-slate-800/60 bg-slate-100 border-slate-200 text-xs text-slate-600 dark:text-slate-400"',
  'className="flex items-center justify-between p-3 rounded-xl bg-slate-100 dark:bg-[#0d0e13] border border-slate-200 dark:border-slate-800/60 text-xs text-slate-600 dark:text-slate-400"'
);

fs.writeFileSync(filePath, content, 'utf8');
console.log('Successfully polished DashboardPage theme tokens!');
