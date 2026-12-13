import { describe, expect, it, vi } from "vitest";
import { publishModels } from "../../scripts/upload-models.mjs";

function setup() {
  const manifest = { folders: { props: ["a.glb", "b.glb"] } };
  const files: [string, Buffer][] = manifest.folders.props.map(name => ["props/" + name, Buffer.alloc(1)]);
  const readLive = vi.fn(async () => Response.json(manifest));
  const send = vi.fn<(name: string, body: Buffer) => Promise<Response>>().mockResolvedValue(new Response());
  return { manifest, files, readLive, send };
}

describe("publishing models", () => {
  it("keeps the previous manifest when a file fails", async () => {
    const job = setup();
    job.send.mockResolvedValueOnce(new Response()).mockResolvedValueOnce(new Response(null, { status: 500 }));
    await expect(publishModels(job)).rejects.toThrow("Previous live manifest kept");
    expect(job.send.mock.calls.map(([name]) => name)).toEqual(["props/a.glb", "props/b.glb"]);
  });

  it("reports missing files and whole folders before sending anything", async () => {
    const job = setup();
    job.readLive.mockResolvedValue(Response.json({ folders: { guard: ["a.glb"], props: ["c.glb"] } }));
    await expect(publishModels(job)).rejects.toThrow("guard/a.glb\nprops/c.glb");
    expect(job.send).not.toHaveBeenCalled();
  });

  it("publishes an intentional removal only when requested", async () => {
    const job = setup();
    job.readLive.mockResolvedValue(Response.json({ folders: { guard: ["a.glb"] } }));
    await publishModels({ ...job, allowRemovals: true });
    expect(job.send).toHaveBeenLastCalledWith("manifest.json", expect.any(Buffer));
  });

  it.each([
    new Response(null, { status: 404 }),
    new Response("invalid JSON"),
    Response.json({ folders: { props: "a.glb" } }),
    Response.json({}),
  ])("stops on an unreadable live manifest even with removals enabled (%#)", async response => {
    const job = setup();
    job.readLive.mockResolvedValue(response);
    await expect(publishModels({ ...job, allowRemovals: true })).rejects.toThrow("Cannot read");
    expect(job.send).not.toHaveBeenCalled();
  });

  it("stops if the live read rejects", async () => {
    const job = setup();
    job.readLive.mockRejectedValue(new Error("offline"));
    await expect(publishModels(job)).rejects.toThrow("Cannot read");
    expect(job.send).not.toHaveBeenCalled();
  });

  it("sends the checked manifest last", async () => {
    const job = setup();
    await publishModels(job);
    expect(job.send.mock.calls.map(([name]) => name)).toEqual(["props/a.glb", "props/b.glb", "manifest.json"]);
    expect(JSON.parse(job.send.mock.calls[2][1].toString())).toEqual(job.manifest);
  });
});
