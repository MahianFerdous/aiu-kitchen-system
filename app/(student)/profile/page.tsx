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
import { useState, useEffect } from "react";
import { toast } from "sonner";

interface ProfileData {
  studentId: string;
  name: string;
  email: string;
  phone: string | null;
  gender: "MALE" | "FEMALE";
  status: string;
  studentType: string;
  academicInfo: {
    type: string;
    year?: number;
    major?: string;
    programName?: string;
    intakeSemester?: string;
  } | null;
  joinedDate: string;
  membership: {
    id: string;
    status: string;
    type: string;
    startDate: string | null;
    endDate: string | null;
  } | null;
  fridge: {
    fridgeNumber: string;
    location: string;
    slotsTaken: number;
    groupName: string;
  } | null;
}

export default function ProfilePage() {
  const { data: session, status } = useSession();
  const [isEditing, setIsEditing] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [profileData, setProfileData] = useState<ProfileData | null>(null);
  const [formData, setFormData] = useState({
    phone: "",
  });

  useEffect(() => {
    if (status === "authenticated" && session?.user?.role === "student") {
      fetchProfile();
    }
  }, [status, session]);

  const fetchProfile = async () => {
    try {
      const response = await fetch(`/api/students/${session?.user?.id}`, {
        credentials: "include",
      });
      if (response.ok) {
        const data = await response.json();
        setProfileData(data);
        setFormData({ phone: data.phone || "" });
      } else {
        toast.error("Failed to load profile");
      }
    } catch (error) {
      console.error("Error fetching profile:", error);
      toast.error("Failed to load profile");
    } finally {
      setIsLoading(false);
    }
  };

  if (status === "loading" || isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin h-8 w-8 border-4 border-blue-600 border-t-transparent rounded-full" />
      </div>
    );
  }

  if (!session || session.user.role !== "student") {
    redirect("/login");
  }

  if (!profileData) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-muted-foreground">Failed to load profile data</p>
      </div>
    );
  }

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const response = await fetch(`/api/students/${session.user.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          phone: formData.phone || null,
        }),
      });

      if (response.ok) {
        toast.success("Profile updated successfully");
        setProfileData({ ...profileData, phone: formData.phone || null });
        setIsEditing(false);
      } else {
        const data = await response.json();
        toast.error(data.error || "Failed to update profile");
      }
    } catch (error) {
      console.error("Error updating profile:", error);
      toast.error("Failed to update profile");
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancel = () => {
    setFormData({ phone: profileData.phone || "" });
    setIsEditing(false);
  };

  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  const genderColor = profileData.gender === "MALE"
    ? "bg-blue-500"
    : "bg-pink-500";

  const getAcademicDisplay = () => {
    if (!profileData.academicInfo) return { type: profileData.studentType, detail: "N/A" };

    if (profileData.academicInfo.type === "FOUNDATION") {
      return {
        type: "Foundation",
        detail: profileData.academicInfo.programName || "N/A",
        extra: profileData.academicInfo.intakeSemester,
      };
    }
    return {
      type: profileData.academicInfo.type === "UNDERGRADUATE" ? "Undergraduate" : "Master",
      detail: profileData.academicInfo.major || "N/A",
      year: profileData.academicInfo.year,
    };
  };

  const academic = getAcademicDisplay();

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
            <Button onClick={handleCancel} variant="outline" disabled={isSaving}>
              <X className="h-4 w-4 mr-2" />
              Cancel
            </Button>
            <Button onClick={handleSave} disabled={isSaving}>
              {isSaving ? (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <Save className="h-4 w-4 mr-2" />
              )}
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
                  {getInitials(profileData.name)}
                </AvatarFallback>
              </Avatar>
              <h2 className="mt-4 text-xl font-semibold">{profileData.name}</h2>
              <p className="text-muted-foreground">{profileData.studentId}</p>
              <div className="mt-2 flex items-center gap-2">
                <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                  profileData.gender === "MALE"
                    ? "bg-blue-100 text-blue-800"
                    : "bg-pink-100 text-pink-800"
                }`}>
                  {profileData.gender === "MALE" ? "Male MPH" : "Female MPH"}
                </span>
              </div>
              <Separator className="my-4 w-full" />
              <div className="w-full space-y-3 text-left">
                <div className="flex items-center gap-3">
                  <Mail className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm truncate">{profileData.email}</span>
                </div>
                <div className="flex items-center gap-3">
                  <Phone className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm">{profileData.phone || "Not provided"}</span>
                </div>
                <div className="flex items-center gap-3">
                  <Calendar className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm">
                    Joined {new Date(profileData.joinedDate).toLocaleDateString("en-MY", {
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
                    value={profileData.name}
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
                    value={profileData.studentId}
                    disabled
                    className="bg-gray-50"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email">Email Address</Label>
                  <Input
                    id="email"
                    value={profileData.email}
                    disabled
                    className="bg-gray-50"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="phone">Phone Number</Label>
                  <Input
                    id="phone"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    disabled={!isEditing}
                    placeholder="e.g., +60123456789"
                    className={!isEditing ? "bg-gray-50" : ""}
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
                    value={academic.type}
                    disabled
                    className="bg-gray-50"
                  />
                </div>
                {academic.year && (
                  <div className="space-y-2">
                    <Label htmlFor="year">Year of Study</Label>
                    <Input
                      id="year"
                      value={`Year ${academic.year}`}
                      disabled
                      className="bg-gray-50"
                    />
                  </div>
                )}
                {academic.extra && (
                  <div className="space-y-2">
                    <Label htmlFor="semester">Intake Semester</Label>
                    <Input
                      id="semester"
                      value={academic.extra}
                      disabled
                      className="bg-gray-50"
                    />
                  </div>
                )}
                <div className="space-y-2 sm:col-span-2">
                  <Label htmlFor="major">
                    {profileData.studentType === "FOUNDATION" ? "Program" : "Major / Program"}
                  </Label>
                  <Input
                    id="major"
                    value={academic.detail}
                    disabled
                    className="bg-gray-50"
                  />
                </div>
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

            {/* Membership & Fridge Info */}
            {(profileData.membership || profileData.fridge) && (
              <>
                <Separator />
                <div className="grid gap-4 sm:grid-cols-2">
                  {profileData.membership && (
                    <div className="p-4 rounded-lg border bg-gray-50">
                      <p className="text-sm text-muted-foreground">Current Membership</p>
                      <p className="font-medium">{profileData.membership.type}</p>
                      <p className={`text-sm ${
                        profileData.membership.status === "ACTIVE"
                          ? "text-green-600"
                          : "text-amber-600"
                      }`}>
                        {profileData.membership.status}
                      </p>
                      {profileData.membership.endDate && (
                        <p className="text-xs text-muted-foreground mt-1">
                          Expires: {new Date(profileData.membership.endDate).toLocaleDateString()}
                        </p>
                      )}
                    </div>
                  )}
                  {profileData.fridge && (
                    <div className="p-4 rounded-lg border bg-gray-50">
                      <p className="text-sm text-muted-foreground">Fridge Allocation</p>
                      <p className="font-medium">{profileData.fridge.fridgeNumber}</p>
                      <p className="text-sm">{profileData.fridge.slotsTaken} slot(s)</p>
                      <p className="text-xs text-muted-foreground mt-1">
                        Group: {profileData.fridge.groupName}
                      </p>
                    </div>
                  )}
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
