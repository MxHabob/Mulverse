import React, { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  RefreshCw,
  Building2,
  LogOut,
  User as UserIcon,
  Plus,
  Box,
  ShieldCheck,
  KeyRound,
  GitBranch,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  useApplicationCustomersQuery,
  useApplicationsQuery,
  useCustomersQuery,
  usePublicKeyQuery,
} from '@/lib/queries';
import { usePlatformStore, useAuthStore } from '@/lib/store';
import { openSheet, type SheetType } from '@/lib/sheets';
import { Button } from '@mulverse/ui/components/button';
import { Badge } from '@mulverse/ui/components/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@mulverse/ui/components/select';
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from '@mulverse/ui/components/dropdown-menu';

export const Header: React.FC = () => {
  const {
    data: customers = [],
    refetch: refetchCustomers,
    isFetching: isFetchingCustomers,
    isError: customersError,
  } = useCustomersQuery();
  const { data: applications = [] } = useApplicationsQuery();
  const location = useLocation();
  const applicationId = location.pathname.match(/^\/applications\/([^/]+)/)?.[1];
  const isApplicationContext = Boolean(applicationId);
  const isCustomerPage = location.pathname.startsWith('/customers');
  const {
    data: applicationCustomerRelations = [],
    isLoading: isLoadingApplicationCustomers,
    isError: isApplicationCustomersError,
  } = useApplicationCustomersQuery(applicationId);
  const {
    isSuccess: isBackendConnected,
    isError: authorityError,
    isFetching: isFetchingAuthority,
    refetch: refetchPK,
  } = usePublicKeyQuery();
  
  const { selectedCustomerId, setSelectedCustomerId } = usePlatformStore();
  const { user, logout } = useAuthStore();
  const application = applications.find((candidate) => candidate.id === applicationId);
  const contextCustomers = isApplicationContext
    ? applicationCustomerRelations.map(({ customer }) => customer)
    : isCustomerPage
      ? customers
      : [];
  const isFetching = isFetchingAuthority || isFetchingCustomers;
  const authorityIsOnline = isBackendConnected && !authorityError;

  const handleSync = async () => {
    try {
      await Promise.all([
        refetchCustomers({ throwOnError: true }),
        refetchPK({ throwOnError: true }),
      ]);
      toast.success('Engine state synchronized', {
        description: 'Authority status and customer data are up to date.',
      });
    } catch (error: unknown) {
      toast.error('Sync failed', {
        description: error instanceof Error ? error.message : 'Could not reach the platform services.',
      });
    }
  };

  const activeCustomerId = customers.some((customer) => customer.id === selectedCustomerId)
    ? selectedCustomerId
    : null;
  const currentWorkspaceCustomer = customers.find((customer) => customer.id === activeCustomerId);
  const currentContextCustomerId = contextCustomers.some((customer) => customer.id === selectedCustomerId)
    ? selectedCustomerId
    : null;
  const currentContextCustomer = contextCustomers.find((customer) => customer.id === currentContextCustomerId);
  const quickActions: { label: string; icon: React.ReactNode; sheet: SheetType }[] = [
    { label: 'New application', icon: <Box className="h-3.5 w-3.5 text-muted-foreground" />, sheet: 'create-application' },
    { label: 'Issue license', icon: <ShieldCheck className="h-3.5 w-3.5 text-muted-foreground" />, sheet: 'issue-license' },
    { label: 'Generate application key', icon: <KeyRound className="h-3.5 w-3.5 text-muted-foreground" />, sheet: 'generate-key' },
    { label: 'Draft release', icon: <GitBranch className="h-3.5 w-3.5 text-muted-foreground" />, sheet: 'create-release' },
    { label: 'New customer', icon: <Building2 className="h-3.5 w-3.5 text-muted-foreground" />, sheet: 'create-customer' },
    { label: 'New user', icon: <UserIcon className="h-3.5 w-3.5 text-muted-foreground" />, sheet: 'create-user' },
  ];

  useEffect(() => {
    if (!isApplicationContext && isCustomerPage && !isFetchingCustomers && selectedCustomerId && !currentWorkspaceCustomer) {
      setSelectedCustomerId(null);
    }
  }, [currentWorkspaceCustomer, isApplicationContext, isCustomerPage, isFetchingCustomers, selectedCustomerId, setSelectedCustomerId]);

  useEffect(() => {
    if (isApplicationContext && !isLoadingApplicationCustomers && !isApplicationCustomersError && selectedCustomerId && !currentContextCustomer) {
      setSelectedCustomerId(null);
    }
  }, [currentContextCustomer, isApplicationContext, isApplicationCustomersError, isLoadingApplicationCustomers, selectedCustomerId, setSelectedCustomerId]);

  return (
    <header className="relative z-10 flex min-h-14 shrink-0 items-center justify-between gap-3 border-b border-border bg-background px-4 sm:px-6">
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <Link
          to="/applications"
          aria-label="Mulverse applications"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-primary text-xs font-black text-primary-foreground"
        >
          M
        </Link>
        <Link to="/applications" className="hidden text-sm font-medium text-foreground sm:inline">
          Mulverse
        </Link>
        {application && (
          <>
            <span aria-hidden="true" className="text-muted-foreground">/</span>
            <span className="truncate text-sm font-medium text-foreground">{application.name}</span>
          </>
        )}
        {contextCustomers.length > 0 && (
          <div className="ml-auto min-w-0 max-w-52">
            <Select
              value={currentContextCustomerId || 'all'}
              onValueChange={(val) => {
                setSelectedCustomerId(val === 'all' ? null : val);
                toast.info(val === 'all' ? 'Showing all customers' : 'Customer context updated');
              }}
            >
              <SelectTrigger
                aria-label="Select customer context"
                className="h-8 w-full min-w-0 gap-2 rounded-md border-transparent bg-transparent px-2 text-xs shadow-none hover:bg-muted"
              >
                <Building2 className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                <SelectValue className="truncate">
                  {currentContextCustomer?.name || 'All customers'}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All customers</SelectItem>
                {contextCustomers.map((customer) => (
                  <SelectItem key={customer.id} value={customer.id}>
                    {customer.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}
        {isApplicationContext && isApplicationCustomersError && (
          <span role="status" className="text-xs text-destructive">Customers unavailable</span>
        )}
        {!isApplicationContext && isCustomerPage && !contextCustomers.length && (
          <span className="text-xs text-muted-foreground">
            {isFetchingCustomers ? 'Loading customers' : customersError ? 'Customers unavailable' : ''}
          </span>
        )}
      </div>

      <div className="flex shrink-0 items-center justify-end gap-1.5">
        {quickActions.length > 0 && <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button size="sm" className="h-8 gap-1.5 px-2.5 text-xs">
              <Plus className="h-3.5 w-3.5 shrink-0" />
              <span>Create</span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-52">
            <DropdownMenuLabel className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground">
              Quick Actions
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            {quickActions.map((action, index) => (
              <React.Fragment key={action.sheet}>
                {index === 4 && <DropdownMenuSeparator />}
                <DropdownMenuItem
                  onClick={() => openSheet(
                    action.sheet,
                    action.sheet === 'issue-license' && activeCustomerId
                      ? { customerId: activeCustomerId }
                      : undefined,
                  )}
                  className="gap-2 text-xs cursor-pointer"
                >
                  {action.icon}
                  <span>{action.label}</span>
                </DropdownMenuItem>
              </React.Fragment>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>}

        <Button
          variant="ghost"
          size="icon"
          onClick={handleSync}
          disabled={isFetching}
          aria-label="Sync platform data"
          title="Sync platform data"
          className="h-8 w-8"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${isFetching ? 'animate-spin text-primary' : 'text-muted-foreground'}`} />
        </Button>

        <Badge variant="outline" className="h-7 gap-1.5 px-2 text-[10px]">
          <span className={`h-1.5 w-1.5 rounded-full ${authorityIsOnline ? 'bg-primary' : authorityError ? 'bg-destructive' : 'bg-muted-foreground'}`} />
          {authorityIsOnline ? 'Online' : authorityError ? 'Offline' : 'Connecting'}
        </Badge>

        <div className="flex items-center gap-1 border-l border-border pl-1.5 sm:pl-2">
          <Link to="/settings">
            <Button
              variant="ghost"
              size="sm"
              className="h-9 gap-2 rounded-lg px-2 text-xs text-foreground hover:bg-muted sm:px-2.5"
            >
              <div className="h-5 w-5 rounded-full bg-primary/10 border border-border flex items-center justify-center text-[10px] font-semibold text-foreground">
                {user?.first_name ? user.first_name[0]?.toUpperCase() : <UserIcon className="h-3 w-3" />}
              </div>
              <span className="hidden sm:inline-block max-w-25 truncate text-xs font-medium">
                {user ? user.first_name || user.email : 'Account'}
              </span>
            </Button>
          </Link>

          <Button
            variant="ghost"
            size="icon"
            onClick={() => {
              logout();
              toast.info('Signed out of session');
            }}
            title="Sign out"
            className="h-8.5 w-8.5 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10"
          >
            <LogOut className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>
    </header>
  );
};
