"use client";

import { useState, useEffect, useCallback } from "react";
import { useSession } from "next-auth/react";
import { redirect } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Bell, Plus, Trash2, Edit2, Megaphone, Wrench, AlertTriangle, Loader2 } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { format } from "date-fns";
import { toast } from "sonner";

interface Announcement {
  announcement_id: string;
  announcement_title: string;
  announcement_body: string;
  announcement_type: string;
  target_gender: string | null;
  target_fridge_id: string | null;
  start_date: string;
  end_date: string | null;
  is_active: boolean;
  created_at: string;
  admin: {
    admin_id: string;
    admin_name: string;
  };
}

export default function AdminAnnouncementsPage() {
  const { data: session, status } = useSession();
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    announcement_title: "",
    announcement_body: "",
    announcement_type: "GENERAL",
    target_gender: "all",
  });

  const fetchAnnouncements = useCallback(async () => {
    try {
      const res = await fetch("/api/announcements", {
        credentials: "include",
      });
      if (res.ok) {
        const data = await res.json();
        setAnnouncements(data);
      }
    } catch (error) {
      console.error("Error fetching announcements:", error);
      toast.error("Failed to load announcements");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (status === "authenticated") {
      fetchAnnouncements();
    }
  }, [status, fetchAnnouncements]);

  if (status === "loading" || loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
      </div>
    );
  }

  if (!session || session.user.role !== "admin") redirect("/login");

  const getTypeIcon = (type: string) => {
    switch (type) {
      case "MAINTENANCE": return <Wrench className="h-4 w-4" />;
      case "URGENT": return <AlertTriangle className="h-4 w-4" />;
      default: return <Megaphone className="h-4 w-4" />;
    }
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case "MAINTENANCE": return "bg-amber-100 text-amber-800";
      case "URGENT": return "bg-red-100 text-red-800";
      default: return "bg-blue-100 text-blue-800";
    }
  };

  const resetForm = () => {
    setFormData({
      announcement_title: "",
      announcement_body: "",
      announcement_type: "GENERAL",
      target_gender: "all",
    });
    setEditingId(null);
  };

  const handleCreate = async () => {
    setIsSubmitting(true);
    try {
      const res = await fetch("/api/announcements", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          announcement_title: formData.announcement_title,
          announcement_body: formData.announcement_body,
          announcement_type: formData.announcement_type,
          target_gender: formData.target_gender === "all" ? null : formData.target_gender,
        }),
      });

      if (res.ok) {
        toast.success("Announcement created successfully");
        setIsDialogOpen(false);
        resetForm();
        fetchAnnouncements();
      } else {
        const data = await res.json();
        toast.error(data.error || "Failed to create announcement");
      }
    } catch (error) {
      console.error("Error creating announcement:", error);
      toast.error("Failed to create announcement");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUpdate = async () => {
    if (!editingId) return;
    setIsSubmitting(true);
    try {
      const res = await fetch(`/api/announcements/${editingId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          announcement_title: formData.announcement_title,
          announcement_body: formData.announcement_body,
          announcement_type: formData.announcement_type,
          target_gender: formData.target_gender === "all" ? null : formData.target_gender,
        }),
      });

      if (res.ok) {
        toast.success("Announcement updated successfully");
        setIsDialogOpen(false);
        resetForm();
        fetchAnnouncements();
      } else {
        const data = await res.json();
        toast.error(data.error || "Failed to update announcement");
      }
    } catch (error) {
      console.error("Error updating announcement:", error);
      toast.error("Failed to update announcement");
    } finally {
      setIsSubmitting(false);
    }
  };

  const toggleActive = async (announcement: Announcement) => {
    try {
      const res = await fetch(`/api/announcements/${announcement.announcement_id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ is_active: !announcement.is_active }),
      });

      if (res.ok) {
        toast.success(`Announcement ${announcement.is_active ? "deactivated" : "activated"}`);
        fetchAnnouncements();
      } else {
        toast.error("Failed to update announcement");
      }
    } catch (error) {
      console.error("Error toggling announcement:", error);
      toast.error("Failed to update announcement");
    }
  };

  const deleteAnnouncement = async (id: string) => {
    if (!confirm("Are you sure you want to delete this announcement?")) return;

    try {
      const res = await fetch(`/api/announcements/${id}`, {
        method: "DELETE",
        credentials: "include",
      });

      if (res.ok) {
        toast.success("Announcement deleted");
        fetchAnnouncements();
      } else {
        toast.error("Failed to delete announcement");
      }
    } catch (error) {
      console.error("Error deleting announcement:", error);
      toast.error("Failed to delete announcement");
    }
  };

  const openEditDialog = (announcement: Announcement) => {
    setFormData({
      announcement_title: announcement.announcement_title,
      announcement_body: announcement.announcement_body,
      announcement_type: announcement.announcement_type,
      target_gender: announcement.target_gender || "all",
    });
    setEditingId(announcement.announcement_id);
    setIsDialogOpen(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Announcements</h1>
          <p className="text-muted-foreground">Manage system announcements</p>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={(open) => {
          setIsDialogOpen(open);
          if (!open) resetForm();
        }}>
          <DialogTrigger asChild>
            <Button><Plus className="h-4 w-4 mr-2" />New Announcement</Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[500px]">
            <DialogHeader>
              <DialogTitle>{editingId ? "Edit Announcement" : "Create Announcement"}</DialogTitle>
              <DialogDescription>
                {editingId ? "Update the announcement details." : "Create a new announcement for students."}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="title">Title</Label>
                <Input
                  id="title"
                  value={formData.announcement_title}
                  onChange={(e) => setFormData({ ...formData, announcement_title: e.target.value })}
                  placeholder="Announcement title"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="body">Message</Label>
                <Textarea
                  id="body"
                  value={formData.announcement_body}
                  onChange={(e) => setFormData({ ...formData, announcement_body: e.target.value })}
                  placeholder="Announcement message"
                  rows={4}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Type</Label>
                  <Select
                    value={formData.announcement_type}
                    onValueChange={(v) => setFormData({ ...formData, announcement_type: v })}
                  >
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="GENERAL">General</SelectItem>
                      <SelectItem value="MAINTENANCE">Maintenance</SelectItem>
                      <SelectItem value="URGENT">Urgent</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Target Audience</Label>
                  <Select
                    value={formData.target_gender}
                    onValueChange={(v) => setFormData({ ...formData, target_gender: v })}
                  >
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Students</SelectItem>
                      <SelectItem value="MALE">Male MPH Only</SelectItem>
                      <SelectItem value="FEMALE">Female MPH Only</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => {
                setIsDialogOpen(false);
                resetForm();
              }}>
                Cancel
              </Button>
              <Button
                onClick={editingId ? handleUpdate : handleCreate}
                disabled={!formData.announcement_title || !formData.announcement_body || isSubmitting}
              >
                {isSubmitting && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                {editingId ? "Update" : "Create"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="p-2 bg-blue-50 rounded-lg">
                <Bell className="h-5 w-5 text-blue-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{announcements.length}</p>
                <p className="text-sm text-muted-foreground">Total</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="p-2 bg-green-50 rounded-lg">
                <Megaphone className="h-5 w-5 text-green-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{announcements.filter(a => a.is_active).length}</p>
                <p className="text-sm text-muted-foreground">Active</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="p-2 bg-amber-50 rounded-lg">
                <Wrench className="h-5 w-5 text-amber-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{announcements.filter(a => a.announcement_type === "MAINTENANCE").length}</p>
                <p className="text-sm text-muted-foreground">Maintenance</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>All Announcements</CardTitle>
          <CardDescription>Manage and edit announcements</CardDescription>
        </CardHeader>
        <CardContent>
          {announcements.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              No announcements yet. Create your first announcement.
            </div>
          ) : (
            <div className="space-y-4">
              {announcements.map((announcement) => (
                <div
                  key={announcement.announcement_id}
                  className={`p-4 rounded-lg border ${announcement.is_active ? "bg-white" : "bg-gray-50 opacity-60"}`}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium ${getTypeColor(announcement.announcement_type)}`}>
                          {getTypeIcon(announcement.announcement_type)}
                          {announcement.announcement_type}
                        </span>
                        {announcement.target_gender && (
                          <span className="text-xs px-2 py-1 rounded-full bg-gray-100 text-gray-600">
                            {announcement.target_gender === "MALE" ? "Male MPH" : "Female MPH"}
                          </span>
                        )}
                        {!announcement.is_active && (
                          <span className="text-xs px-2 py-1 rounded-full bg-gray-200 text-gray-600">Inactive</span>
                        )}
                      </div>
                      <h3 className="font-semibold text-lg">{announcement.announcement_title}</h3>
                      <p className="text-muted-foreground mt-1">{announcement.announcement_body}</p>
                      <p className="text-xs text-muted-foreground mt-2">
                        Created: {format(new Date(announcement.created_at), "dd MMM yyyy")} by {announcement.admin.admin_name}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Switch
                        checked={announcement.is_active}
                        onCheckedChange={() => toggleActive(announcement)}
                      />
                      <Button variant="ghost" size="icon" onClick={() => openEditDialog(announcement)}>
                        <Edit2 className="h-4 w-4 text-blue-500" />
                      </Button>
                      <Button variant="ghost" size="icon" onClick={() => deleteAnnouncement(announcement.announcement_id)}>
                        <Trash2 className="h-4 w-4 text-red-500" />
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
