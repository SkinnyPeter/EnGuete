"use client";

import { ChevronUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ProductCodeLookup } from "@/components/products/product-code-lookup";

interface ScanPanelProps {
  /**
   * True only when this panel is in the viewport.
   * ProductCodeLookup (and its BarcodeScanner) is only mounted while active
   * so the camera is never requested on initial page load.
   */
  isActive: boolean;
  onBack: () => void;
}

export function ScanPanel({ isActive, onBack }: ScanPanelProps) {
  return (
    <div className="flex h-full w-full flex-col bg-background">
      {/* Sticky top bar with back button */}
      <div className="sticky top-0 z-10 flex items-center justify-between border-b bg-background/95 px-4 py-3 backdrop-blur">
        <h2 className="text-base font-semibold">Scanner</h2>
        <Button
          aria-label="Return to today view"
          onClick={onBack}
          size="sm"
          variant="ghost"
          className="gap-1.5 text-muted-foreground"
        >
          <ChevronUp aria-hidden="true" className="h-4 w-4" />
          Back
        </Button>
      </div>

      {/* Scrollable scan content — only mount scanner when visible */}
      <div className="flex-1 overflow-y-auto px-4 py-4">
        {isActive ? (
          <ProductCodeLookup />
        ) : (
          <div className="flex h-full items-center justify-center">
            <p className="text-sm text-muted-foreground">
              Swipe down or press Back to return.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
