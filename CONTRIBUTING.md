# Contributing to LangWire

Thanks for your interest in contributing to LangWire.

## Getting Started

1. Fork the repository.
2. Create a feature branch from `main`.
3. Install dependencies:

```bash
npm install
```

4. Run checks locally before opening a PR:

```bash
npm run build
npm test
```

## Code Style

- Language: TypeScript.
- Prefer small, focused changes.
- Keep public APIs stable unless the change explicitly requires a breaking update.
- Use clear names for methods, types, and variables.
- Add tests for new behavior and bug fixes.
- Keep README and docs in sync with API changes.

## Pull Request Process

1. Ensure your branch is up to date with `main`.
2. Include a clear PR title and description.
3. Explain:
   - What changed
   - Why it changed
   - How it was tested
4. Link related issues (if any).
5. Wait for CI to pass and address review feedback.

## Commit Messages

Use concise, descriptive commit messages, for example:

- `Add getStats and history export/import`
- `Fix OpenRouter baseURL configuration`
- `Update README for new ChatResponse hint field`

## Reporting Issues

Use the issue templates for bug reports and feature requests.

## Code of Conduct

Be respectful and constructive in all discussions and reviews.
