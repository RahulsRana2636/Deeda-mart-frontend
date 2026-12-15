"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Plus, MapPin, ArrowLeft } from "lucide-react";
import PageHeader from "@/components/ui/PageHeader";
import Button from "@/components/ui/Button";
import AddressList from "@/features/addresses/components/AddressList";
import AddressForm from "@/features/addresses/components/AddressForm";
import DeleteAddressDialog from "@/features/addresses/components/DeleteAddressDialog";
import { useAddressStore } from "@/features/addresses/store/useAddressStore";
import type { Address } from "@/features/addresses/types";

export default function AddressesPage() {
  const [activeTab, setActiveTab] = useState<"list" | "form">("list");
  const [editingAddress, setEditingAddress] = useState<Address | null>(null);
  const [deletingAddress, setDeletingAddress] = useState<Address | null>(null);

  const addresses = useAddressStore((state) => state.addresses);
  const deleteAddress = useAddressStore((state) => state.deleteAddress);
  const isDeleting = useAddressStore((state) => state.isDeleting);

  const handleStartAdd = () => {
    setEditingAddress(null);
    setActiveTab("form");
  };

  const handleStartEdit = (address: Address) => {
    setEditingAddress(address);
    setActiveTab("form");
  };

  const handleConfirmDelete = async (addressId: string) => {
    await deleteAddress(addressId);
    setDeletingAddress(null);
  };

  return (
    <main className="pb-16 pt-8">
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Page Header */}
        <PageHeader
          title="Delivery Addresses"
          description="Manage your shipping destinations, default address, and delivery pin locations."
          breadcrumbs={[
            { label: "Home", href: "/" },
            { label: "Addresses" },
          ]}
          actions={
            <div className="flex items-center gap-2.5">
              <Link href="/">
                <Button
                  variant="outline"
                  size="md"
                  icon={<ArrowLeft className="w-4 h-4" />}
                >
                  Back to Home
                </Button>
              </Link>
              {activeTab === "list" ? (
                <Button
                  variant="primary"
                  size="md"
                  onClick={handleStartAdd}
                  icon={<Plus className="w-4 h-4" />}
                  className="shadow-sm shadow-indigo-600/20"
                >
                  Add New Address
                </Button>
              ) : (
                <Button
                  variant="primary"
                  size="md"
                  onClick={() => {
                    setEditingAddress(null);
                    setActiveTab("list");
                  }}
                  icon={<ArrowLeft className="w-4 h-4" />}
                >
                  Back to Addresses
                </Button>
              )}
            </div>
          }
        />

        {/* View Switcher Tabs */}
        <div className="flex border-b border-slate-200 text-sm font-medium">
          <button
            type="button"
            onClick={() => {
              setEditingAddress(null);
              setActiveTab("list");
            }}
            className={`flex items-center gap-2 border-b-2 px-4 pb-3 transition-colors ${
              activeTab === "list"
                ? "border-indigo-600 text-indigo-600 font-semibold"
                : "border-transparent text-slate-500 hover:text-slate-700"
            }`}
          >
            <MapPin className="w-4 h-4" />
            <span>Saved Addresses ({addresses.length})</span>
          </button>

          <button
            type="button"
            onClick={handleStartAdd}
            className={`flex items-center gap-2 border-b-2 px-4 pb-3 transition-colors ${
              activeTab === "form" && !editingAddress
                ? "border-indigo-600 text-indigo-600 font-semibold"
                : "border-transparent text-slate-500 hover:text-slate-700"
            }`}
          >
            <Plus className="w-4 h-4" />
            <span>Add New Address</span>
          </button>

          {editingAddress && activeTab === "form" && (
            <span className="flex items-center gap-2 border-b-2 border-indigo-600 px-4 pb-3 font-semibold text-indigo-600">
              <span>Editing: {editingAddress.label}</span>
            </span>
          )}
        </div>

        {/* Content Section */}
        {activeTab === "list" ? (
          <div className="space-y-4">
            <AddressList
              onAddAddress={handleStartAdd}
              onEdit={handleStartEdit}
              onDelete={(address) => setDeletingAddress(address)}
            />
          </div>
        ) : (
          <div className="max-w-3xl">
            <AddressForm
              initialAddress={editingAddress}
              onSuccess={() => {
                setEditingAddress(null);
                setActiveTab("list");
              }}
              onCancel={() => {
                setEditingAddress(null);
                setActiveTab("list");
              }}
            />
          </div>
        )}
      </div>

      {/* Delete Confirmation Modal Dialog */}
      <DeleteAddressDialog
        isOpen={Boolean(deletingAddress)}
        address={deletingAddress}
        onClose={() => setDeletingAddress(null)}
        onConfirm={handleConfirmDelete}
        isDeleting={isDeleting}
      />
      </main>
  );
}
