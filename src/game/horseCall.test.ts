import { expect, it, vi } from "vitest";
import { BoxIndex } from "./boxIndex";
import type { Game } from "./engine";
import { horses } from "./engine/horses";
import { CALL, HORSE } from "./engine/shared";
import { hudMsg } from "./hudMsg";

// A wall stops the horse. It can only reach the player if there is room on the far side.
function callPastWall(room: boolean) {
  const h = { x: 0, y: 0, z: 0, yaw: 0, speed: 0, kind: "kuda", spec: HORSE };
  const toast = vi.fn();
  const g = {
    ...horses,
    myHorse: h, p: { x: 0, y: 0, z: 30 }, camYaw: 0, guards: [], hoofPhase: 0, toast,
    solid: new BoxIndex([{ minX: -5, maxX: 5, minY: 0, maxY: 4, minZ: 2, maxZ: 3 }]),
    wet: () => false,
    world: { waterLevel: () => null, clear: () => room },
  } as unknown as Game;
  g.callHorse();
  for (let i = 0; i < (CALL.stuck + 2) * 30 && g.called; i++) g.stepCalled(1 / 30);
  expect(g.called).toBeNull();
  expect(h.speed).toBe(0);
  return { g, h, toast };
}

it("reports a failed whistle when the horse is blocked and has nowhere to arrive", () => {
  const { g, h, toast } = callPastWall(false);
  expect(h.z).toBeLessThan(2);
  expect(g.canCall()).toBe(true);
  expect(toast).toHaveBeenLastCalledWith(hudMsg("play.toast.horseNoWay"));
});

it("reports arrival when the horse finds room beyond the wall", () => {
  const { g, h, toast } = callPastWall(true);
  expect(g.p.z - h.z).toBeLessThan(CALL.show);
  expect(toast).toHaveBeenLastCalledWith(hudMsg("play.toast.horseCame"));
});
