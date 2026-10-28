import React, { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowUpRight, Building2, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@mulverse/ui/components/badge';
import { Button } from '@mulverse/ui/components/button';
import { Card, CardContent } from '@mulverse/ui/components/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@mulverse/ui/components/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@mulverse/ui/components/table';
import { TableSkeleton } from '@/components/loading/data-skeletons';
import { extractErrorMessage } from '@/lib/api';
import { useApplicationCustomersQuery, useAttachApplicationToCustomerMutation, useCustomersQuery } from '@/lib/queries';
import { usePlatformStore } from '@/lib/store';

export const ApplicationCustomersPage: React.FC = () => {
  const { applicationId = '' } = useParams<{ applicationId: string }>();
  const { data: customers = [], isLoading, isError, error } = useApplicationCustomersQuery(applicationId);
  const { data: allCustomers = [] } = useCustomersQuery();
  const setSelectedCustomerId = usePlatformStore((state) => state.setSelectedCustomerId);
  const [customerId, setCustomerId] = useState('');
  const attachMutation = useAttachApplicationToCustomerMutation(customerId);

  const attachedIds = useMemo(() => new Set(customers.map(({ customer }) => customer.id)), [customers]);
  const availableCustomers = allCustomers.filter((customer) => !attachedIds.has(customer.id));

  const attachCustomer = async () => {
    if (!customerId) return;
    try {
      await attachMutation.mutateAsync({ application_id: applicationId });
      toast.success('Customer linked to application');
      setCustomerId('');
    } catch (attachError: unknown) {
      toast.error('Failed to link customer', {
        description: extractErrorMessage(attachError, 'The customer could not be linked to this application.'),
      });
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">Customers</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Customers connected to this application and their deployment status.
          </p>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Select value={customerId || 'none'} onValueChange={(value) => setCustomerId(value === 'none' ? '' : value)}>
            <SelectTrigger aria-label="Select customer to link" className="w-full sm:w-64">
              <SelectValue placeholder="Choose a customer" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">Choose a customer</SelectItem>
              {availableCustomers.map((customer) => (
                <SelectItem key={customer.id} value={customer.id}>{customer.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button onClick={() => void attachCustomer()} disabled={!customerId || attachMutation.isPending} className="gap-2">
            <Plus className="h-4 w-4" />
            Link customer
          </Button>
        </div>
      </div>

      {isLoading ? (
        <TableSkeleton rows={5} />
      ) : isError ? (
        <Card role="alert" className="border-destructive/30">
          <CardContent className="p-5 text-sm text-destructive">
            {extractErrorMessage(error, 'Failed to load this application’s customers.')}
          </CardContent>
        </Card>
      ) : customers.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center gap-3 py-14 text-center">
            <Building2 className="h-8 w-8 text-muted-foreground" />
            <div>
              <h2 className="font-semibold text-foreground">No customers linked</h2>
              <p className="mt-1 text-sm text-muted-foreground">Choose an existing customer above to connect it to this application.</p>
            </div>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Customer</TableHead>
                <TableHead>Deployment</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Linked</TableHead>
                <TableHead className="text-right">Details</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {customers.map(({ customer, relationship }) => (
                <TableRow key={relationship.id}>
                  <TableCell>
                    <div className="font-medium text-foreground">{customer.name}</div>
                    <div className="font-mono text-xs text-muted-foreground">{customer.slug}</div>
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {relationship.environment || 'Default'}
                  </TableCell>
                  <TableCell>
                    <Badge variant={relationship.status === 'active' ? 'default' : 'secondary'}>
                      {relationship.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {new Date(relationship.created_at).toLocaleDateString()}
                  </TableCell>
                  <TableCell className="text-right">
                    <Button asChild variant="ghost" size="sm" className="gap-1">
                      <Link
                        to="/customers/applications"
                        onClick={() => setSelectedCustomerId(customer.id)}
                      >
                        Manage
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </Link>
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}
    </div>
  );
};
