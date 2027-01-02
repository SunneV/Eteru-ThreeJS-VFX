export const scatterSource=`local function scatter(self, data, at)
    local mesh = assert(asset:CreateEditableMesh(), "No memory for falling leaves")
    local row = {mesh = mesh, center = Vector3.new(0, AIR.height, 0)}
    table.insert(self.parts, row)
    local items, ids, offsets = {}, {}, {}
    local limits = AIR.dimensions * (AIR.step * 32760)
    mesh:AddVertex(-limits)
    mesh:AddVertex(limits)
    for i = 1, AIR.items do
        local kind, first = byte(data, at), #ids + 1
        items[i] = {first = first, kind = kind, unit = buffer.readf32(data, at+4)}
        local ink = Color3.fromRGB(byte(data, at+1), byte(data, at+2), byte(data, at+3))
        local light = mesh:AddColor(ink, 1)
        local shade = mesh:AddColor(ink:Lerp(Color3.new(), .25), 1)
        local count = if kind == 0 then 6 elseif kind < 3 then 4 else 2
        for j = 1, count do
            local angle = math.pi*2*j/count
            table.insert(ids, mesh:AddVertex(Vector3.new(math.cos(angle), math.sin(angle), 0)*.001))
        end
        local function triangle(a, b, c, tone)
            local f = mesh:AddTriangle(ids[first+a], ids[first+b], ids[first+c])
            mesh:SetFaceColors(f, {tone, tone, light})
        end
        if kind == 0 then
            triangle(0, 1, 3, light)
            triangle(1, 2, 3, light)
            triangle(0, 3, 5, shade)
            triangle(3, 4, 5, shade)
        elseif kind < 3 then
            triangle(0, 1, 2, light)
            triangle(1, 0, 3, light)
            triangle(0, 2, 3, shade)
            triangle(2, 1, 3, shade)
        elseif kind == 4 then
            triangle(-2, -1, 0, light)
            triangle(0, -1, 1, light)
        end
        at += 8
    end
    local motion = buffer.create(BYTES-at)
    buffer.copy(motion, 0, data, at)
    local cursor = 0
    for i = 0, AIR.frames do
        offsets[i] = cursor
        cursor += 2 + index(motion, cursor) * 14
    end
    assert(at+cursor == BYTES, "Invalid plant drift")
    local part = makePart(mesh)
    row.part, row.size = part, part.MeshSize
    part.Name, part.CastShadow = "Leaves and wind", false
    self.air = {mesh = mesh, items = items, ids = ids, keys = offsets, motion = motion,
        positions = table.create(#ids, Vector3.zero), clear = table.create(#ids, Vector3.zero)}
end

local function axis(data, n)
    return Vector3.new(signed(data, n), signed(data, n+1), signed(data, n+2))
end

local function leaf(out, i, p, u, v)
    local n = u:Cross(v)
    local fold = if n.Magnitude > 0 then n.Unit*(u.Magnitude*.36) else Vector3.zero
    out[i], out[i+3] = p+v, p-v
    out[i+1], out[i+2] = p+u*.72+v*.45-fold, p+u-v*.17-fold
    out[i+4], out[i+5] = p-u-v*.17-fold, p-u*.72+v*.45-fold
end

local function airPose(self, phase)
    local s, scale = self.air, AIR.dimensions
    local data, out = s.motion, s.positions
    local key = math.min(AIR.frames-1, math.floor(phase))
    local a, b = s.keys[key], s.keys[key+1]
    local lastA, lastB = a+2+index(data, a)*14, b+2+index(data, b)*14
    a += 2
    b += 2
    local fraction = phase-key
    table.move(s.clear, 1, #out, 1, out)
    while a < lastA or b < lastB do
        local x = if a < lastA then index(data, a) else 65535
        local y = if b < lastB then index(data, b) else 65535
        local item = s.items[math.min(x, y)]
        local i, size = item.first, item.unit
        local p, u, v
        if x == y then
            p = vector(data, a+2):Lerp(vector(data, b+2), fraction)
            u = axis(data, a+8):Lerp(axis(data, b+8), fraction)
            v = axis(data, a+11):Lerp(axis(data, b+11), fraction)
            a += 14
            b += 14
        else
            local j = if x < y then a else b
            p, u, v = vector(data, j+2), axis(data, j+8), axis(data, j+11)
            if x < y then a += 14 size *= 1-fraction else b += 14 size *= fraction end
        end
        p *= scale * AIR.step
        u *= scale * size
        v *= scale * size
        if item.kind == 0 then
            leaf(out, i, p, u, v)
        elseif item.kind < 3 then
            local n = u:Cross(v)
            local side = if n.Magnitude > 0 then n.Unit * u.Magnitude else Vector3.zero
            out[i], out[i+1] = p+v, p-v*.61+u
            out[i+2], out[i+3] = p-v*.61-u, p+side
        else
            out[i], out[i+1] = p+u, p-u
        end
    end
    s.mesh:BatchSetValues(s.ids, out)
end
`
