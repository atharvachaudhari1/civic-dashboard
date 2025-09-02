import { MediaUploader } from "@/components/media-uploader"
import { AppShell } from "@/components/app-shell"

export default function UploadReportMediaPage() {
  return (
    <AppShell>
      <main className="mx-auto w-full max-w-4xl p-4 md:p-6 flex flex-col gap-6">
        <header className="flex flex-col gap-2">
          <h1 className="text-2xl font-semibold text-pretty">Upload Media to Your Reports</h1>
          <p className="text-sm text-muted-foreground">
            Select one of your reports and upload images or videos. Files are stored in Supabase Storage.
          </p>
        </header>
        <MediaUploader />
      </main>
    </AppShell>
  )
}
