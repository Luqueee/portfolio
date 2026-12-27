export const email = 'luqueee_@outlook.es'

export const technologies = {
  React: 'react_dark.svg',
  'React Router': 'reactrouter.svg',
  Linux: 'linux.svg',
  Grafana: 'grafana.svg',
  TypeScript: 'typescript.svg',
  'Node.js': 'nodejs.svg',
  Python: 'python.svg',
  Go: 'golang_dark.svg',
  MongoDB: 'mongodb-icon-dark.svg',
  PostgreSQL: 'postgresql.svg',
  Docker: 'docker.svg',
  Redis: 'redis.svg',
} as const

export type Technology = keyof typeof technologies

export const everydayTechnologies = {
  Frontend: ['React', 'TypeScript', 'React Router'],
  Backend: ['Go', 'Python', 'Node.js'],
  Data: ['PostgreSQL', 'MongoDB', 'Redis'],
  Infrastructure: ['Docker', 'Linux', 'Grafana'],
} as const satisfies Record<string, readonly Technology[]>

export const experience = [
  {
    name: 'NaN-tic',
    href: 'https://www.nan-tic.com/es',
    role: 'Internship',
    period: 'Since March 2026',
    description: 'I build and adapt Tryton ERP modules in Python. I also tested how a local language model handled real ERP tasks on a single GPU.',
    story: '/projects/qwen-a10',
    storyLabel: 'The single-GPU experiment',
  },
  {
    name: 'KenaBot',
    href: 'https://kena.bot',
    role: 'Fullstack & infrastructure',
    period: '2+ years',
    description: 'I design the React dashboard and build the backend services behind it, including the gateway that connects modules to the bot.',
    story: '/experience/kenabot',
    storyLabel: 'Inside KenaBot',
  },
] as const

export const socialLinks = {
  github: { label: 'GitHub', icon: 'github', href: 'https://github.com/luqueee', external: true },
  instagram: { label: 'Instagram', icon: 'instagram', href: 'https://www.instagram.com/adria.cabreraa', external: true },
  email: { label: 'Email', icon: 'email', href: `mailto:${email}`, external: false },
} as const
