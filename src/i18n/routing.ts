import { createNavigation } from 'next-intl/navigation';
import { routing } from './routing-config';

export { routing };
export { Link } from './PrefetchDisabledLink';
export const { redirect, usePathname, useRouter, getPathname } = createNavigation(routing);
