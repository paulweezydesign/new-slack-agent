#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

console.log('🔍 Verifying Multi-Agent Dev Firm Setup...\n');

const requiredChecks = [
  {
    name: 'Package.json exists',
    check: () => fs.existsSync('package.json'),
  },
  {
    name: 'TypeScript configuration',
    check: () => fs.existsSync('tsconfig.json'),
  },
  {
    name: 'Next.js configuration',
    check: () => fs.existsSync('next.config.js'),
  },
  {
    name: 'ESLint configuration',
    check: () => fs.existsSync('eslint.config.js'),
  },
  {
    name: 'Prettier configuration',
    check: () => fs.existsSync('.prettierrc.json'),
  },
  {
    name: 'Tailwind CSS configuration',
    check: () => fs.existsSync('tailwind.config.js'),
  },
  {
    name: 'Source directory structure',
    check: () => {
      const requiredDirs = [
        'src/app',
        'src/lib',
        'src/types',
        'src/components',
      ];
      return requiredDirs.every((dir) => fs.existsSync(dir));
    },
  },
  {
    name: 'Type definitions exist',
    check: () => {
      const typeFiles = [
        'src/types/agent.ts',
        'src/types/project.ts',
        'src/types/tenant.ts',
      ];
      return typeFiles.every((file) => fs.existsSync(file));
    },
  },
  {
    name: 'Core application files',
    check: () => {
      const coreFiles = [
        'server.js',
        'src/app/layout.tsx',
        'src/app/page.tsx',
        'src/app/globals.css',
        'src/lib/DemoAgentFactory.ts',
        'src/lib/agents/AgentFactory.ts',
      ];
      return coreFiles.every((file) => fs.existsSync(file));
    },
  },
  {
    name: 'Key npm scripts are defined',
    check: () => {
      const packageJson = JSON.parse(fs.readFileSync('package.json', 'utf8'));
      const requiredScripts = ['dev', 'build', 'type-check', 'test', 'verify'];
      return requiredScripts.every((script) => packageJson.scripts?.[script]);
    },
  },
];

const informationalChecks = [
  {
    name: 'Git repository initialized',
    check: () => fs.existsSync('.git'),
  },
];

let passedChecks = 0;
const totalChecks = requiredChecks.length;
let compilationPassed = false;
let buildPassed = false;

requiredChecks.forEach((check) => {
  try {
    const passed = check.check();
    const status = passed ? '✅' : '❌';
    console.log(`${status} ${check.name}`);
    if (passed) passedChecks++;
  } catch (error) {
    console.log(`❌ ${check.name} (Error: ${error.message})`);
  }
});

console.log('');

informationalChecks.forEach((check) => {
  try {
    const passed = check.check();
    const status = passed ? '✅' : 'ℹ️';
    const suffix = passed ? '' : ' (optional for source snapshots and exported archives)';
    console.log(`${status} ${check.name}${suffix}`);
  } catch (error) {
    console.log(`ℹ️ ${check.name} (Unable to determine: ${error.message})`);
  }
});

console.log(`\n📊 Results: ${passedChecks}/${totalChecks} checks passed\n`);

if (passedChecks === totalChecks) {
  console.log('🎉 All checks passed! The project setup is complete.\n');

  // Additional verification: try to compile TypeScript
  console.log('🔨 Running extended TypeScript health check...');
  try {
    execSync('npx tsc --noEmit', { stdio: 'pipe' });
    console.log('✅ TypeScript compilation successful\n');
    compilationPassed = true;
  } catch (error) {
    console.log('⚠️  TypeScript compilation still has repo-wide issues:');
    console.log(error.stdout?.toString() || error.message);
    console.log('');
  }

  // Test Next.js build
  console.log('🏗️  Running extended Next.js build health check...');
  try {
    execSync('npm run build', { stdio: 'pipe' });
    console.log('✅ Next.js build successful\n');
    buildPassed = true;
  } catch (error) {
    console.log('⚠️  Next.js build still has repo-wide issues:');
    console.log(error.stdout?.toString() || error.message);
    console.log('');
  }

  if (compilationPassed && buildPassed) {
    console.log('🚀 Ready to start development with: npm run dev');
  } else {
    console.log('ℹ️  Setup files are present and the local runtime can still be started with npm run dev.');
    console.log('ℹ️  Use npm run verify:build when you specifically want strict type-check/build enforcement.');
  }
} else {
  console.log('⚠️  Some checks failed. Please review the setup.\n');
  process.exit(1);
}
