const { UserService } = require("../../src/modules/users/user.service");

describe("eliminacion de usuarios", () => {
  test("no elimina una cuenta con dispositivos, para conservar sus lecturas", async () => {
    const repository = { countDevices: jest.fn().mockResolvedValue(1), delete: jest.fn() };

    await expect(new UserService(repository).delete("u1")).rejects.toMatchObject({ statusCode: 409 });
    expect(repository.delete).not.toHaveBeenCalled();
  });

  test("elimina una cuenta sin dispositivos", async () => {
    const repository = { countDevices: jest.fn().mockResolvedValue(0), delete: jest.fn() };

    await expect(new UserService(repository).delete("u2")).resolves.toEqual({ id: "u2" });
    expect(repository.delete).toHaveBeenCalledWith("u2");
  });
});
