const ROLE_STACK: ReadonlyMap<string, string[]> = new Map([
  [
    'GlobalLogic|Senior Software Engineer',
    ['Python', 'Go', 'TypeScript', 'Next.js', 'NestJS', 'LangGraph', 'PostgreSQL', 'AWS', 'Azure'],
  ],
  [
    'Globant|Full-Stack Developer',
    ['React', 'Next.js', 'Node.js', 'Lit', 'DynamoDB', 'AWS Lambda'],
  ],
  ['IDW|Frontend Developer', ['React', 'TypeScript', 'Vite', 'Redux', 'AWS']],
  [
    'Peru Software S.A.C.|Full-Stack Developer',
    ['React', 'Node.js', 'MongoDB', 'Vue', 'Laravel', 'GCP Cloud Run'],
  ],
]);

export function roleStack(company: string, role: string): string[] {
  return ROLE_STACK.get(`${company}|${role}`) ?? [];
}
