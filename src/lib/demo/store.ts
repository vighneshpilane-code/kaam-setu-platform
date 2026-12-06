import { resetDemoDbState } from "@/lib/demo/db";
import { jobsRepo } from "@/lib/demo/jobs-repo";
import { metricsRepo } from "@/lib/demo/metrics-repo";
import { workersRepo } from "@/lib/demo/workers-repo";

export const demoStore = {
  ...workersRepo,
  ...jobsRepo,
  ...metricsRepo,
  resetDemoDatabase() {
    return resetDemoDbState();
  },
};
