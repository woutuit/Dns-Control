import { useState } from "react";
import { useRoute, Link } from "wouter";
import { 
  useGetDomain, 
  useListDnsRecords, 
  useCreateDnsRecord, 
  useUpdateDnsRecord, 
  useDeleteDnsRecord,
  useUpdateDomain,
  getGetDomainQueryKey,
  getListDnsRecordsQueryKey
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { 
  ArrowLeft, Globe, ShieldCheck, ShieldAlert, Plus, 
  MoreHorizontal, Trash2, Edit2, Save, X, Server, Activity, AlertCircle 
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";

const recordTypes = ["A", "AAAA", "CNAME", "MX", "TXT", "NS", "SRV", "CAA", "PTR"] as const;

const recordSchema = z.object({
  type: z.enum(recordTypes),
  name: z.string().min(1, "Name is required"),
  value: z.string().min(1, "Value is required"),
  ttl: z.coerce.number().min(60, "TTL must be at least 60"),
  priority: z.coerce.number().optional().nullable(),
});

export function DomainDetail() {
  const [, params] = useRoute("/domains/:id");
  const domainId = Number(params?.id);
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [createOpen, setCreateOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);

  const { data: domain, isLoading: isDomainLoading } = useGetDomain(domainId, {
    query: { enabled: !!domainId, queryKey: getGetDomainQueryKey(domainId) }
  });

  const { data: records, isLoading: isRecordsLoading } = useListDnsRecords(domainId, {
    query: { enabled: !!domainId, queryKey: getListDnsRecordsQueryKey(domainId) }
  });

  const createRecord = useCreateDnsRecord({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListDnsRecordsQueryKey(domainId) });
        setCreateOpen(false);
        form.reset();
        toast({ title: "Record added" });
      },
      onError: () => toast({ title: "Error adding record", variant: "destructive" })
    }
  });

  const updateRecord = useUpdateDnsRecord({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListDnsRecordsQueryKey(domainId) });
        setEditingId(null);
        toast({ title: "Record updated" });
      },
      onError: () => toast({ title: "Error updating record", variant: "destructive" })
    }
  });

  const deleteRecord = useDeleteDnsRecord({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListDnsRecordsQueryKey(domainId) });
        toast({ title: "Record deleted" });
      }
    }
  });

  const updateDomain = useUpdateDomain({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetDomainQueryKey(domainId) });
        toast({ title: "Domain settings updated" });
      }
    }
  });

  const form = useForm<z.infer<typeof recordSchema>>({
    resolver: zodResolver(recordSchema),
    defaultValues: {
      type: "A",
      name: "@",
      value: "",
      ttl: 3600,
    },
  });

  const editForm = useForm<z.infer<typeof recordSchema>>({
    resolver: zodResolver(recordSchema),
  });

  const startEdit = (record: any) => {
    editForm.reset({
      type: record.type as any,
      name: record.name,
      value: record.value,
      ttl: record.ttl,
      priority: record.priority,
    });
    setEditingId(record.id);
  };

  if (isDomainLoading) return <div className="p-8"><Skeleton className="h-12 w-64 mb-8" /><Skeleton className="h-64 w-full" /></div>;
  if (!domain) return <div className="p-8 text-center"><AlertCircle className="mx-auto h-12 w-12 text-muted-foreground mb-4" /><h2 className="text-xl font-semibold">Domain not found</h2></div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center space-x-4">
        <Button variant="ghost" size="icon" asChild className="shrink-0">
          <Link href="/domains">
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </Button>
        <div>
          <div className="flex items-center space-x-3">
            <h1 className="text-3xl font-bold tracking-tight">{domain.name}</h1>
            <Badge variant="outline" className={
              domain.status === 'active' ? 'bg-green-500/10 text-green-500 border-green-500/20' : 
              domain.status === 'pending' ? 'bg-yellow-500/10 text-yellow-500 border-yellow-500/20' : 
              'bg-gray-500/10 text-gray-500 border-gray-500/20'
            }>
              {domain.status.toUpperCase()}
            </Badge>
          </div>
          <p className="text-muted-foreground">Managed via {domain.registrar}</p>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        <Card className="md:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <div>
              <CardTitle>DNS Records</CardTitle>
              <CardDescription>Manage zone file records</CardDescription>
            </div>
            <Dialog open={createOpen} onOpenChange={setCreateOpen}>
              <DialogTrigger asChild>
                <Button size="sm">
                  <Plus className="mr-2 h-4 w-4" />
                  Add Record
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Add DNS Record</DialogTitle>
                </DialogHeader>
                <Form {...form}>
                  <form onSubmit={form.handleSubmit((d) => createRecord.mutate({ id: domainId, data: d as any }))} className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <FormField control={form.control} name="type" render={({ field }) => (
                        <FormItem>
                          <FormLabel>Type</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger><SelectValue placeholder="Select type" /></SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {recordTypes.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}
                            </SelectContent>
                          </Select>
                        </FormItem>
                      )} />
                      <FormField control={form.control} name="name" render={({ field }) => (
                        <FormItem>
                          <FormLabel>Name</FormLabel>
                          <FormControl><Input {...field} /></FormControl>
                        </FormItem>
                      )} />
                    </div>
                    <FormField control={form.control} name="value" render={({ field }) => (
                      <FormItem>
                        <FormLabel>Value / Target</FormLabel>
                        <FormControl><Input {...field} /></FormControl>
                      </FormItem>
                    )} />
                    <div className="grid grid-cols-2 gap-4">
                      <FormField control={form.control} name="ttl" render={({ field }) => (
                        <FormItem>
                          <FormLabel>TTL (seconds)</FormLabel>
                          <FormControl><Input type="number" {...field} /></FormControl>
                        </FormItem>
                      )} />
                      {(form.watch("type") === "MX" || form.watch("type") === "SRV") && (
                        <FormField control={form.control} name="priority" render={({ field }) => (
                          <FormItem>
                            <FormLabel>Priority</FormLabel>
                            <FormControl><Input type="number" {...field} value={field.value || ""} /></FormControl>
                          </FormItem>
                        )} />
                      )}
                    </div>
                    <DialogFooter>
                      <Button type="submit" disabled={createRecord.isPending}>Add Record</Button>
                    </DialogFooter>
                  </form>
                </Form>
              </DialogContent>
            </Dialog>
          </CardHeader>
          <CardContent>
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[100px]">Type</TableHead>
                    <TableHead>Name</TableHead>
                    <TableHead>Value</TableHead>
                    <TableHead className="w-[80px] text-right">TTL</TableHead>
                    <TableHead className="w-[100px] text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {isRecordsLoading ? (
                    Array.from({ length: 3 }).map((_, i) => (
                      <TableRow key={i}><TableCell colSpan={5}><Skeleton className="h-8 w-full" /></TableCell></TableRow>
                    ))
                  ) : records?.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} className="h-32 text-center text-muted-foreground">
                        No DNS records found.
                      </TableCell>
                    </TableRow>
                  ) : (
                    records?.map((record) => editingId === record.id ? (
                      <TableRow key={`edit-${record.id}`} className="bg-muted/50">
                        <TableCell colSpan={5} className="p-2">
                           <Form {...editForm}>
                            <form onSubmit={editForm.handleSubmit((d) => updateRecord.mutate({ id: record.id, data: d as any }))} className="flex items-center gap-2">
                              <FormField control={editForm.control} name="type" render={({ field }) => (
                                <Select onValueChange={field.onChange} defaultValue={field.value}>
                                  <SelectTrigger className="w-[100px] h-8"><SelectValue /></SelectTrigger>
                                  <SelectContent>{recordTypes.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
                                </Select>
                              )} />
                              <FormField control={editForm.control} name="name" render={({ field }) => (
                                <Input className="h-8 flex-1" {...field} />
                              )} />
                              <FormField control={editForm.control} name="value" render={({ field }) => (
                                <Input className="h-8 flex-1" {...field} />
                              )} />
                              <FormField control={editForm.control} name="ttl" render={({ field }) => (
                                <Input className="h-8 w-[80px] text-right" type="number" {...field} />
                              )} />
                              <div className="flex items-center justify-end w-[100px] gap-1">
                                <Button size="icon" variant="ghost" className="h-8 w-8 text-green-500" type="submit" disabled={updateRecord.isPending}>
                                  <Save className="h-4 w-4" />
                                </Button>
                                <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => setEditingId(null)} type="button">
                                  <X className="h-4 w-4" />
                                </Button>
                              </div>
                            </form>
                          </Form>
                        </TableCell>
                      </TableRow>
                    ) : (
                      <TableRow key={record.id}>
                        <TableCell className="font-mono text-xs font-medium">{record.type}</TableCell>
                        <TableCell className="font-mono text-sm">{record.name}</TableCell>
                        <TableCell className="font-mono text-sm truncate max-w-[200px]" title={record.value}>{record.value}</TableCell>
                        <TableCell className="text-right text-xs text-muted-foreground">{record.ttl}</TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-1 opacity-50 hover:opacity-100 transition-opacity">
                            <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => startEdit(record)}>
                              <Edit2 className="h-3.5 w-3.5" />
                            </Button>
                            <Button size="icon" variant="ghost" className="h-8 w-8 text-destructive hover:bg-destructive/10" onClick={() => deleteRecord.mutate({ id: record.id })}>
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Settings</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <h4 className="text-sm font-medium flex items-center">
                    <ShieldCheck className="h-4 w-4 mr-2 text-primary" />
                    Auto SSL
                  </h4>
                  <p className="text-xs text-muted-foreground">Provision certificates automatically</p>
                </div>
                <Switch 
                  checked={domain.sslEnabled} 
                  onCheckedChange={(checked) => updateDomain.mutate({ id: domainId, data: { sslEnabled: checked } })}
                />
              </div>
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <h4 className="text-sm font-medium flex items-center">
                    <Activity className="h-4 w-4 mr-2 text-primary" />
                    Auto Renew
                  </h4>
                  <p className="text-xs text-muted-foreground">Prevent accidental expiration</p>
                </div>
                <Switch 
                  checked={domain.autoRenew} 
                  onCheckedChange={(checked) => updateDomain.mutate({ id: domainId, data: { autoRenew: checked } })}
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Nameservers</CardTitle>
              <CardDescription>Delegated authorities</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {domain.nameservers.map((ns, i) => (
                  <div key={i} className="flex items-center justify-between p-2 rounded border bg-muted/30 font-mono text-sm">
                    <span>{ns}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}