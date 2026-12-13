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

  it("names a rejected file and gives the storage reason", async () => {
    const job = setup();
    job.send.mockResolvedValue(Response.json({ message: "Too large" }, { status: 413 }));
    await expect(publishModels(job)).rejects.toThrow("props/a.glb failed (HTTP 413): Too large");
  });

  it("distinguishes an unconfirmed manifest send from a failed asset", async () => {
    const job = setup();
    job.send.mockResolvedValueOnce(new Response()).mockResolvedValueOnce(new Response()).mockRejectedValue(new Error());
    await expect(publishModels(job)).rejects.toThrow(/manifest.json failed.*Check the live manifest/);
  });

  it("sends only selected assets, including both terrain copies, then the complete manifest", async () => {
    const job = setup();
    job.manifest.folders.props.push("land.f32");
    job.files.push(["props/land.f32.sgz", Buffer.alloc(1)], ["props/land.f32", Buffer.alloc(2)]);
    await publishModels({ ...job, only: ["props/land.f32"] });
    expect(job.send.mock.calls.map(([name]) => name)).toEqual(["props/land.f32.sgz", "props/land.f32", "manifest.json"]);
    expect(JSON.parse(job.send.mock.calls[2][1].toString())).toEqual(job.manifest);
  });

  it("rejects typos and omitted additions before uploading", async () => {
    const job = setup();
    job.readLive.mockImplementation(async () => Response.json({ folders: { props: ["a.glb"] } }));
    await expect(publishModels({ ...job, only: ["props/typo.glb"] })).rejects.toThrow("Unknown model");
    await expect(publishModels({ ...job, only: ["props/a.glb"] })).rejects.toThrow("props/b.glb");
    expect(job.send).not.toHaveBeenCalled();
  });

  it("withholds the manifest if a selected file disappears", async () => {
    const job = setup();
    await expect(publishModels({ ...job, files: [], only: ["props/a.glb"] })).rejects.toThrow("Missing selected");
    expect(job.send).not.toHaveBeenCalled();
  });

  it("sends the checked manifest last", async () => {
    const job = setup();
    await publishModels(job);
    expect(job.send.mock.calls.map(([name]) => name)).toEqual(["props/a.glb", "props/b.glb", "manifest.json"]);
    expect(JSON.parse(job.send.mock.calls[2][1].toString())).toEqual(job.manifest);
  });
});
