import { matchPath, NavLink, useLocation } from 'react-router-dom';

export const ApplicationNavigation = () => {
  const { pathname } = useLocation();
  const applicationId =
    matchPath('/applications/:applicationId/*', pathname)?.params.applicationId ??
    matchPath('/applications/:applicationId', pathname)?.params.applicationId;
  const items = applicationId
    ? [
        { path: `/applications/${encodeURIComponent(applicationId)}`, label: 'Overview', exact: true },
        { path: `/applications/${encodeURIComponent(applicationId)}/customers`, label: 'Customers' },
        { path: `/applications/${encodeURIComponent(applicationId)}/plans`, label: 'Plans' },
        { path: `/applications/${encodeURIComponent(applicationId)}/licenses`, label: 'Licenses' },
        { path: `/applications/${encodeURIComponent(applicationId)}/keys`, label: 'Keys' },
        { path: `/applications/${encodeURIComponent(applicationId)}/releases`, label: 'Releases' },
        { path: `/applications/${encodeURIComponent(applicationId)}/trials`, label: 'Trials' },
      ]
    : [
        { path: '/applications', label: 'Applications', exact: true },
        { path: '/customers', label: 'Customers' },
        { path: '/access/users', label: 'Team' },
        { path: '/trials', label: 'Trials' },
        { path: '/audit', label: 'Audit log' },
        { path: '/company', label: 'Internal teams' },
        { path: '/settings', label: 'Settings' },
      ];

  return (
    <nav aria-label="Workspace sections" className="border-b border-border bg-background">
      <div className="flex min-h-10 items-center gap-6 overflow-x-auto px-4 sm:px-6">
        {items.map(({ path, label, exact }) => (
          <NavLink
            key={path}
            to={path}
            end={exact}
            className={({ isActive }) =>
              `relative flex h-10 shrink-0 items-center text-sm transition-colors ${
                isActive ? 'font-medium text-foreground' : 'text-muted-foreground hover:text-foreground'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <span>{label}</span>
                {isActive && <span className="absolute inset-x-0 bottom-0 h-0.5 rounded-full bg-primary" />}
              </>
            )}
          </NavLink>
        ))}
      </div>
    </nav>
  );
};
