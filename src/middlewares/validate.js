import { AppError } from '../app-error.js';

function formatPath(pathSegments) {
  if (!pathSegments || pathSegments.length === 0) return '';
  return pathSegments.reduce((acc, segment) => {
    if (typeof segment === 'number') return `${acc}[${segment}]`;
    return acc ? `${acc}.${segment}` : String(segment);
  }, '');
}

export function formatZodIssues(issues) {
  return issues.map((issue) => ({ path: formatPath(issue.path), message: issue.message }));
}

export function validate(schema, source = 'body', message = 'Invalid request data') {
  return (req, _res, next) => {
    const input = req[source] ?? {};
    const result = schema.safeParse(input);

    if (!result.success) {
      return next(new AppError(422, 'VALIDATION_ERROR', message, formatZodIssues(result.error.issues)));
    }

    req.validated = { ...(req.validated ?? {}), [source]: result.data };
    next();
  };
}
