"use client";

import { useSession } from "next-auth/react";
import { redirect } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  User,
  Mail,
  Phone,
  GraduationCap,
  Calendar,
  MapPin,
  Edit2,
  Save,
  X,
  Loader2
} from "lucide-react";
import { useState, useEffect, useCallback } from "react";
import { toast } from "sonner";

interface ProfileData {
  student_id: string;
  student_name: string;
  student_email: string;
  student_phone: string | null;
  student_type: string;
  student_status: string;
  gender: string;
  created_at: string;
  program_name?: string;
  intake_semester?: string;
  student_year?: number;
  student_major?: string;
  has_active_membership: boolean;
  membership: unknown | null;
  fridge_allocation: unknown | null;
}

export default function ProfilePage() {
  const { data: session, status } = useSession();
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [profileData, setProfileData] = useState<ProfileData | null>(null);
  const [formData, setFormData] = useState({
    student_phone: "",
  });

  const fetchProfile = useCallback(async () => {
    try {
      const res = await fetch("/api/student/profile", {
        credentials: "include",
      });
      if (res.ok) {
        const data = await res.json();
        setProfileData(data);
        setFormData({ student_phone: data.student_phone || "" });
      }
    } catch (error) {
      console.error("Error fetching profile:", error);
      toast.error("Failed to load profile");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (status === "authenticated") {
      fetchProfile();
    }
  }, [status, fetchProfile]);

  if (status === "loading" || loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
      </div>
    );
  }

  if (!session || session.user.role !== "student") {
    redirect("/login");
  }

  if (!profileData) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-muted-foreground">Failed to load profile</p>
      </div>
    );
  }

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await fetch("/api/student/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ student_phone: formData.student_phone }),
      });

      if (res.ok) {
        toast.success("Profile updated successfully");
        setIsEditing(false);
        fetchProfile();
      } else {
        toast.error("Failed to update profile");
      }
    } catch (error) {
      console.error("Error updating profile:", error);
      toast.error("Failed to update profile");
    } finally {
      setSaving(false);
    }
  };

  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  const genderColor = profileData.gender === "MALE" ? "bg-blue-500" : "bg-pink-500";

  const formatStudentType = (type: string) => {
    return type.charAt(0) + type.slice(1).toLowerCase();
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">My Profile</h1>
          <p className="text-muted-foreground">View and manage your account information</p>
        </div>
        {!isEditing ? (
          <Button onClick={() => setIsEditing(true)} variant="outline">
            <Edit2 className="h-4 w-4 mr-2" />
            Edit Profile
          </Button>
        ) : (
          <div className="flex gap-2">
            <Button onClick={() => {
              setIsEditing(false);
              setFormData({ student_phone: profileData.student_phone || "" });
            }} variant="outline">
              <X className="h-4 w-4 mr-2" />
              Cancel
            </Button>
            <Button onClick={handleSave} disabled={saving}>
              {saving ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Save className="h-4 w-4 mr-2" />}
              Save Changes
            </Button>
          </div>
        )}
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        {/* Profile Card */}
        <Card className="md:col-span-1">
          <CardContent className="pt-6">
            <div className="flex flex-col items-center text-center">
              <Avatar className={`h-24 w-24 ${genderColor}`}>
                <AvatarFallback className="text-white text-2xl font-bold bg-transparent">
                  {getInitials(profileData.student_name)}
                </AvatarFallback>
              </Avatar>
              <h2 className="mt-4 text-xl font-semibold">{profileData.student_name}</h2>
              <p className="text-muted-foreground">{profileData.student_id}</p>
              <div className="mt-2 flex items-center gap-2">
                <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                  profileData.gender === "MALE"
                    ? "bg-blue-100 text-blue-800"
                    : "bg-pink-100 text-pink-800"
                }`}>
                  {profileData.gender === "MALE" ? "Male MPH" : "Female MPH"}
                </span>
                <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                  profileData.student_status === "ACTIVE"
                    ? "bg-green-100 text-green-800"
                    : "bg-gray-100 text-gray-800"
                }`}>
                  {profileData.student_status}
                </span>
              </div>
              <Separator className="my-4 w-full" />
              <div className="w-full space-y-3 text-left">
                <div className="flex items-center gap-3">
                  <Mail className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm truncate">{profileData.student_email}</span>
                </div>
                <div className="flex items-center gap-3">
                  <Phone className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm">{profileData.student_phone || "Not set"}</span>
                </div>
                <div className="flex items-center gap-3">
                  <Calendar className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm">
                    Joined {new Date(profileData.created_at).toLocaleDateString("en-MY", {
                      month: "long",
                      year: "numeric"
                    })}
                  </span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Details Card */}
        <Card className="md:col-span-2">
          <CardHeader>
            <CardTitle>Account Information</CardTitle>
            <CardDescription>Your personal and academic details</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Personal Information */}
            <div>
              <h3 className="text-sm font-medium text-muted-foreground mb-4 flex items-center gap-2">
                <User className="h-4 w-4" />
                Personal Information
              </h3>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="name">Full Name</Label>
                  <Input
                    id="name"
                    value={profileData.student_name}
                    disabled
                    className="bg-gray-50"
                  />
                  <p className="text-xs text-muted-foreground">
                    Contact admin to change your name
                  </p>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="studentId">Student ID</Label>
                  <Input
                    id="studentId"
                    value={profileData.student_id}
                    disabled
                    className="bg-gray-50"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email">Email Address</Label>
                  <Input
                    id="email"
                    value={profileData.student_email}
                    disabled
                    className="bg-gray-50"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="phone">Phone Number</Label>
                  <Input
                    id="phone"
                    value={formData.student_phone}
                    onChange={(e) => setFormData({ ...formData, student_phone: e.target.value })}
                    disabled={!isEditing}
                    className={!isEditing ? "bg-gray-50" : ""}
                    placeholder="+60123456789"
                  />
                </div>
              </div>
            </div>

            <Separator />

            {/* Academic Information */}
            <div>
              <h3 className="text-sm font-medium text-muted-foreground mb-4 flex items-center gap-2">
                <GraduationCap className="h-4 w-4" />
                Academic Information
              </h3>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="type">Student Type</Label>
                  <Input
                    id="type"
                    value={formatStudentType(profileData.student_type)}
                    disabled
                    className="bg-gray-50"
                  />
                </div>
                {profileData.student_year && (
                  <div className="space-y-2">
                    <Label htmlFor="year">Year of Study</Label>
                    <Input
                      id="year"
                      value={`Year ${profileData.student_year}`}
                      disabled
                      className="bg-gray-50"
                    />
                  </div>
                )}
                {(profileData.student_major || profileData.program_name) && (
                  <div className="space-y-2 sm:col-span-2">
                    <Label htmlFor="major">Major / Program</Label>
                    <Input
                      id="major"
                      value={profileData.student_major || profileData.program_name || ""}
                      disabled
                      className="bg-gray-50"
                    />
                  </div>
                )}
                {profileData.intake_semester && (
                  <div className="space-y-2">
                    <Label htmlFor="intake">Intake Semester</Label>
                    <Input
                      id="intake"
                      value={profileData.intake_semester}
                      disabled
                      className="bg-gray-50"
                    />
                  </div>
                )}
              </div>
            </div>

            <Separator />

            {/* MPH Information */}
            <div>
              <h3 className="text-sm font-medium text-muted-foreground mb-4 flex items-center gap-2">
                <MapPin className="h-4 w-4" />
                Kitchen Assignment
              </h3>
              <div className="p-4 rounded-lg border bg-gray-50">
                <div className="flex items-center gap-4">
                  <div className={`p-3 rounded-full ${
                    profileData.gender === "MALE" ? "bg-blue-100" : "bg-pink-100"
                  }`}>
                    <MapPin className={`h-5 w-5 ${
                      profileData.gender === "MALE" ? "text-blue-600" : "text-pink-600"
                    }`} />
                  </div>
                  <div>
                    <p className="font-medium">
                      {profileData.gender === "MALE" ? "Male MPH" : "Female MPH"}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      Multi-Purpose Hall Kitchen Area
                    </p>
                  </div>
                </div>
              </div>
              <p className="text-xs text-muted-foreground mt-2">
                Your MPH assignment is based on your gender and cannot be changed.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
