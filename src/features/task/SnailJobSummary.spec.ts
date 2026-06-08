import { describe, it, expect, vi, beforeEach } from "vitest";
import { flushPromises, mount } from "@vue/test-utils";
import { i18n } from "@/i18n";
import SnailJobSummary from "./SnailJobSummary.vue";
import * as api from "@/api/snailjob";

vi.mock("@/api/snailjob", () => ({
  getSnailJobStats: vi.fn(),
  getSnailJobJobs: vi.fn(),
  getSnailJobExecutions: vi.fn(),
}));

const mockApi = vi.mocked(api);

// Element Plus components aren't registered in the unit context; stub them. The stats cards
// (plain divs) still render, which is what we assert on.
const stubs = ["el-collapse", "el-collapse-item", "el-table", "el-table-column", "el-tag"];

function mountSummary() {
  return mount(SnailJobSummary, { global: { plugins: [i18n], stubs } });
}

describe("SnailJobSummary", () => {
  beforeEach(() => vi.clearAllMocks());

  it("renders the summary with live stats when the endpoint responds", async () => {
    mockApi.getSnailJobStats.mockResolvedValue({
      jobTotal: 3,
      jobEnabled: 2,
      execTotal: 6,
      execSuccess: 5,
      execFail: 1,
    });
    mockApi.getSnailJobJobs.mockResolvedValue([
      {
        id: 1,
        jobName: "asset-cleanup",
        groupName: "stackrivet_test_group",
        executorInfo: "stackRivetDispatchExecutor",
        jobStatus: 1,
        triggerType: 2,
        triggerInterval: "10",
        nextTriggerAt: 1_780_000_000_000,
      },
    ]);
    mockApi.getSnailJobExecutions.mockResolvedValue([
      {
        id: 1,
        jobId: 1,
        jobName: "asset-cleanup",
        groupName: "stackrivet_test_group",
        taskBatchStatus: 3,
        taskBatchStatusLabel: "SUCCESS",
        executionAt: 1_780_000_000_000,
      },
    ]);

    const wrapper = mountSummary();
    await flushPromises();
    await flushPromises();

    expect(wrapper.find(".sr-snailjob").exists()).toBe(true);
    const nums = wrapper.findAll(".sr-snailjob__stat-num").map((n) => n.text());
    expect(nums).toEqual(expect.arrayContaining(["2/3", "5", "1", "6"]));
    expect(mockApi.getSnailJobJobs).toHaveBeenCalled();
    expect(mockApi.getSnailJobExecutions).toHaveBeenCalled();
  });

  it("hides entirely when the summary endpoint is unavailable (module off / forbidden)", async () => {
    mockApi.getSnailJobStats.mockRejectedValue(new Error("Request failed with status code 404"));

    const wrapper = mountSummary();
    await flushPromises();
    await flushPromises();

    expect(wrapper.find(".sr-snailjob").exists()).toBe(false);
  });
});
