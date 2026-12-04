"use client";

import { useState } from "react";
import Navbar from "@/components/layout/Navbar";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";

export default function SettingsPage() {
  const [name, setName] = useState("Prasiddh Chauhan");
  const [email, setEmail] = useState("prasiddh@example.com");
  const [phone, setPhone] = useState("+91 98765 43210");
  const [saved, setSaved] = useState(false);

  const handleSave = () => {
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <main className="min-h-screen bg-bg-primary">
      <Navbar />

      <div className="pt-24 px-4 max-w-2xl mx-auto pb-20">
        <h1 className="text-3xl font-bold font-[var(--font-display)] mb-2">Account Settings</h1>
        <p className="text-text-secondary mb-8">Manage your profile and preferences.</p>

        {/* Profile Section */}
        <section className="bg-bg-surface border border-border-subtle rounded-2xl p-6 mb-6">
          <h2 className="font-semibold text-lg mb-4">Profile</h2>

          {/* Avatar */}
          <div className="flex items-center gap-4 mb-6">
            <div className="w-16 h-16 rounded-full bg-gradient-to-br from-accent-coral to-accent-blue flex items-center justify-center text-2xl font-bold">
              PC
            </div>
            <div>
              <p className="font-medium">{name}</p>
              <button className="text-sm text-accent-coral hover:underline">Change photo</button>
            </div>
          </div>

          <div className="space-y-4">
            <Input
              label="Full Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
            <Input
              label="Email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <Input
              label="Phone Number"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              hint="Verified ✓"
            />
          </div>

          <Button className="mt-6" onClick={handleSave}>
            {saved ? "✓ Saved" : "Save Changes"}
          </Button>
        </section>

        {/* Preferences */}
        <section className="bg-bg-surface border border-border-subtle rounded-2xl p-6 mb-6">
          <h2 className="font-semibold text-lg mb-4">Preferences</h2>

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium text-sm">Email Notifications</p>
                <p className="text-xs text-text-tertiary">Get notified about bookings and new events</p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input type="checkbox" defaultChecked className="sr-only peer" />
                <div className="w-11 h-6 bg-bg-elevated rounded-full peer peer-checked:bg-accent-coral transition-colors after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:after:translate-x-5" />
              </label>
            </div>

            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium text-sm">Push Notifications</p>
                <p className="text-xs text-text-tertiary">Reminders before events</p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input type="checkbox" defaultChecked className="sr-only peer" />
                <div className="w-11 h-6 bg-bg-elevated rounded-full peer peer-checked:bg-accent-coral transition-colors after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:after:translate-x-5" />
              </label>
            </div>

            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium text-sm">Marketing Emails</p>
                <p className="text-xs text-text-tertiary">Deals, offers, and partner promotions</p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input type="checkbox" className="sr-only peer" />
                <div className="w-11 h-6 bg-bg-elevated rounded-full peer peer-checked:bg-accent-coral transition-colors after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:after:translate-x-5" />
              </label>
            </div>
          </div>
        </section>

        {/* Danger Zone */}
        <section className="bg-bg-surface border border-error/20 rounded-2xl p-6">
          <h2 className="font-semibold text-lg text-error mb-4">Danger Zone</h2>
          <p className="text-sm text-text-secondary mb-4">
            Permanently delete your account and all associated data. This action cannot be undone.
          </p>
          <Button variant="outline" className="border-error/50 text-error hover:bg-error/10">
            Delete Account
          </Button>
        </section>
      </div>
    </main>
  );
}
