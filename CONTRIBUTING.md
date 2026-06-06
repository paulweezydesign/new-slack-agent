# Contributing to Multi-Agent Development Firm

Thank you for your interest in contributing to the Multi-Agent Development Firm! This document provides guidelines and information for contributors.

## 🚀 Getting Started

### Prerequisites

- Node.js 18 or higher
- npm or yarn package manager
- Git
- Basic understanding of TypeScript and React

### Development Setup

1. **Fork the repository** on GitHub
2. **Clone your fork locally:**
   ```bash
   git clone https://github.com/YOUR_USERNAME/multi-agent-dev-firm.git
   cd multi-agent-dev-firm
   ```

3. **Install dependencies:**
   ```bash
   npm install
   ```

4. **Verify the setup:**
   ```bash
   npm run verify
   ```

5. **Start the development server:**
   ```bash
   npm run dev
   ```

## 📋 Development Guidelines

### Code Style

We use automated tools to maintain code quality:

- **ESLint**: For code linting and best practices
- **Prettier**: For consistent code formatting
- **TypeScript**: For type safety (strict mode enabled)

Run these commands before committing:

```bash
npm run lint        # Check for linting issues
npm run format      # Format code with Prettier
npm run type-check  # Verify TypeScript types
npm test           # Run all tests
```

### Commit Messages

We follow the [Conventional Commits](https://www.conventionalcommits.org/) specification:

```
type(scope): description

[optional body]

[optional footer]
```

**Types:**
- `feat`: New feature
- `fix`: Bug fix
- `docs`: Documentation changes
- `style`: Code style changes (formatting, etc.)
- `refactor`: Code refactoring
- `test`: Adding or updating tests
- `chore`: Maintenance tasks

**Examples:**
```bash
git commit -m "feat(agents): add backend developer agent type"
git commit -m "fix(api): resolve agent creation validation error"
git commit -m "docs(readme): update installation instructions"
```

### Branch Naming

Use descriptive branch names with the following pattern:

```
type/short-description
```

**Examples:**
- `feat/mongodb-integration`
- `fix/agent-factory-bug`
- `docs/api-documentation`
- `refactor/type-definitions`

## 🧪 Testing

### Writing Tests

- Write unit tests for all new functions and components
- Use React Testing Library for component tests
- Follow the existing test patterns in `src/lib/__tests__/`

### Test Commands

```bash
npm test              # Run all tests
npm run test:watch    # Run tests in watch mode
npm run test:coverage # Generate coverage report
```

### Test Structure

```typescript
// Example test file structure
describe('FeatureName', () => {
  beforeEach(() => {
    // Setup code
  });

  test('should do something specific', () => {
    // Test implementation
    expect(result).toBeDefined();
  });

  test('should handle error cases', () => {
    // Error handling tests
  });
});
```

## 🏗️ Architecture Guidelines

### Agent Development

When creating new agent types:

1. **Define types** in `src/types/agent.ts`
2. **Update AgentFactory** with new agent configuration
3. **Add capabilities** specific to the agent role
4. **Write comprehensive tests**
5. **Update documentation**

### Component Structure

Follow React best practices:

- Use functional components with hooks
- Implement proper TypeScript typing
- Keep components focused and reusable
- Write tests for complex logic

### API Development

For new API endpoints:

- Follow RESTful conventions
- Implement proper error handling
- Add input validation
- Include comprehensive JSDoc comments
- Write integration tests

## 📁 Project Structure

Understanding the codebase organization:

```
src/
├── app/              # Next.js App Router
│   ├── api/         # API routes
│   └── ...          # Pages and layouts
├── components/      # Reusable React components
├── lib/            # Core business logic
├── types/          # TypeScript type definitions
└── utils/          # Utility functions
```

## 🐛 Bug Reports

When reporting bugs, please include:

1. **Clear description** of the issue
2. **Steps to reproduce** the problem
3. **Expected vs actual behavior**
4. **Environment details** (OS, Node version, etc.)
5. **Console errors** or relevant logs
6. **Screenshots** if applicable

Use this template:

```markdown
## Bug Description
Brief description of the issue

## Steps to Reproduce
1. Step one
2. Step two
3. Step three

## Expected Behavior
What should happen

## Actual Behavior
What actually happens

## Environment
- OS: [e.g., macOS 12.0]
- Node.js: [e.g., 18.17.0]
- npm: [e.g., 9.6.7]
- Browser: [e.g., Chrome 114.0]

## Additional Context
Any other relevant information
```

## 💡 Feature Requests

For new features:

1. **Check existing issues** to avoid duplicates
2. **Describe the problem** the feature would solve
3. **Propose a solution** with implementation details
4. **Consider alternatives** and trade-offs
5. **Provide examples** of usage

## 🔄 Pull Request Process

### Before Submitting

1. **Ensure all tests pass:**
   ```bash
   npm run verify:build
   ```

2. **Update documentation** if needed
3. **Add tests** for new functionality
4. **Follow code style guidelines**

### PR Template

```markdown
## Description
Brief description of changes

## Type of Change
- [ ] Bug fix
- [ ] New feature
- [ ] Documentation update
- [ ] Refactoring
- [ ] Other (please describe)

## Testing
- [ ] Tests pass locally
- [ ] New tests added (if applicable)
- [ ] Manual testing completed

## Checklist
- [ ] Code follows style guidelines
- [ ] Self-review completed
- [ ] Documentation updated
- [ ] No breaking changes (or documented)
```

### Review Process

1. **Automated checks** must pass (CI/CD)
2. **Code review** by maintainers
3. **Testing** on different environments
4. **Documentation** review if applicable
5. **Approval** and merge by maintainers

## 📝 Documentation

### Code Documentation

- Use JSDoc comments for functions and classes
- Include examples in complex implementations
- Document API endpoints with OpenAPI/Swagger
- Keep README.md up to date

### Architecture Decisions

Document significant decisions in:
- Code comments for complex logic
- README.md for user-facing changes
- Architecture Decision Records (ADRs) for major decisions

## 🤝 Community Guidelines

### Be Respectful
- Use inclusive language
- Be constructive in feedback
- Help others learn and grow
- Respect different perspectives

### Communication
- Ask questions if anything is unclear
- Provide context in discussions
- Be patient with response times
- Use GitHub issues for technical discussions

## 🏆 Recognition

Contributors will be recognized:
- In the project's contributor list
- In release notes for significant contributions
- Through GitHub's contributor statistics

## 📞 Getting Help

- **GitHub Issues**: For bugs and feature requests
- **Discussions**: For general questions and ideas
- **Code Review**: During pull request process

## 📚 Resources

- [TypeScript Handbook](https://www.typescriptlang.org/docs/)
- [Next.js Documentation](https://nextjs.org/docs)
- [React Testing Library](https://testing-library.com/docs/react-testing-library/intro/)
- [Jest Documentation](https://jestjs.io/docs/getting-started)

---

Thank you for contributing to the Multi-Agent Development Firm! 🤖✨