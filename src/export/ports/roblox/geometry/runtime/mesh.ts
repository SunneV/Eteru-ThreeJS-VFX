export const meshSource=`local asset = game:GetService("AssetService")
local read8, read16, read32, float = buffer.readu8, buffer.readu16, buffer.readu32, buffer.readf32
local function release(self)
    for _, row in ipairs(self.parts) do
        if row.part then row.part:Destroy() end
        if row.mesh then row.mesh:Destroy() end
    end
end

local function bind(mesh, row, def, stream, start)
    local cursor = start
    local ids, colors, owners, windows = {}, {}, {}, {}
    local function vertex(i)
        local k = #ids + 1
        ids[k] = mesh:AddVertex(Vector3.zero)
        owners[k] = i
    end
    for i = 1, row.count do
        colors[i] = mesh:AddColor(Color3.new(), 1)
        if not def[5] then vertex(i) end
    end
    for i = 1, def[6] do
        local n = read16(stream,cursor)
        windows[i] = {last = #ids + n, bits = cursor + 2}
        cursor += 2 + 2*((N + 15)//16)
        for _ = 1, n do
            vertex(read16(stream,cursor)+1)
            cursor += 2
        end
    end
    for i = 1, def[2] do
        local a = read16(stream,cursor) + 1
        local b = read16(stream,cursor+2) + 1
        local c = read16(stream,cursor+4) + 1
        local id = mesh:AddTriangle(ids[a],ids[b],ids[c])
        mesh:SetFaceColors(id, {colors[owners[a]],colors[owners[b]],colors[owners[c]]})
        cursor += 6
    end
    row.ids, row.colors, row.last = ids, colors, table.create(row.count)
    row.points, row.ink = table.create(row.count, Vector3.zero), table.create(row.count, Color3.new())
    local count = read16(stream,cursor)
    cursor += 2
    row.motion = table.create(count)
    for i = 1, count do
        row.motion[i] = {last = read16(stream,cursor), bits = cursor + 2}
        cursor += 2 + 2*((N + 1)//2)
    end
    assert(count > 0 and row.motion[count].last == row.count, "Invalid 3D motion layout")
    if def[5] then
        row.owners, row.windows, row.slots = owners, windows, table.create(#ids)
    end
    return cursor
end

local function build(self)
    local cursor, first = 0, 0
    for _, def in ipairs(layers) do
        assert(not destroyed, "Destroyed")
        local count, tris = def[1], def[2]
        local row = {first = first, count = count, fade = def[7]}
        table.insert(self.parts, row)
        local mesh = assert(asset:CreateEditableMesh(), "No EditableMesh memory")
        row.mesh = mesh
        -- Fixed extents keep moving vertices inside the part bounds even
        -- when the first pose is folded or completely invisible.
        -- Unconnected support vertices have no rasterized diagonal.
        mesh:AddVertex(Vector3.new(-.5,-.5,-.5))
        mesh:AddVertex(Vector3.new(.5,.5,.5))
        cursor = bind(mesh, row, def, self.stream, cursor)
        first += count
        local part = asset:CreateMeshPartAsync(Content.fromObject(mesh), {
            CollisionFidelity = Enum.CollisionFidelity.Box, RenderFidelity = Enum.RenderFidelity.Precise
        })
        row.part, row.size = part, part.MeshSize
        part.Name = def[3]
        part.Anchored, part.CastShadow = true, false
        part.CanCollide, part.CanTouch, part.CanQuery = false, false, false
        -- The Studio default tint dims the sampled vertex colors a second time.
        part.Color = def[4] and Color3.new(.88,.88,.88) or Color3.new(1,1,1)
        part.Material = def[4] and Enum.Material.Neon or Enum.Material.SmoothPlastic
        part.Transparency = def[5] and 0 or .015
        part.DoubleSided = true
    end
    assert(cursor + 4*N == PREFIX and first * 10 + 16 == STRIDE, "Invalid 3D geometry layout")
end

`
