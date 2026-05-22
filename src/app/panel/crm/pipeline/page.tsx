import PipelineBoard from "../components/pipeline/PipelineBoard";
import ModuleBanner from "@/components/ModuleBanner";
import { Kanban } from "lucide-react";

export default function PipelinePage() {
  return (
    <div className="space-y-8">
      <div className="-mt-6 lg:-mt-10">
        <ModuleBanner 
          title="SATIŞ PIPELINE"
          subtitle="Adaylarınızı sürükle-bırak yöntemiyle yönetin, satış süreçlerini anlık takip edin."
          icon={<Kanban className="w-6 h-6 text-indigo-500" />}
        />
      </div>

      <div className="-mt-10">
        <PipelineBoard />
      </div>
    </div>
  );
}
