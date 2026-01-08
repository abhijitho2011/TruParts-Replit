import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Monitor } from "lucide-react";

export default function POS() {
  return (
    <div className="p-6">
      <div className="flex items-center gap-3 mb-6">
        <Monitor className="h-6 w-6 text-muted-foreground" />
        <h1 className="text-2xl font-bold" data-testid="text-page-title">Point of Sale</h1>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>POS Terminal</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground" data-testid="text-pos-placeholder">
            Point of Sale terminal coming soon. This will provide a streamlined interface for quick sales transactions.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
