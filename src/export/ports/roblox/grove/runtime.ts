export const meshSource=`local asset = game:GetService("AssetService")
local byte, signed, int16, index = buffer.readu8, buffer.readi8, buffer.readi16, buffer.readu16
local function release(self)
    for _, row in ipairs(self.parts) do
        if row.part then row.part:Destroy() end
        if row.mesh then row.mesh:Destroy() end
    end
    for _, image in ipairs(self.maps) do image:Destroy() end
end

local function color(data, at)
    return Vector3.new(byte(data, at), byte(data, at+1), byte(data, at+2))
end

local function tint(pixels, data, start, m)
    local w, side, count = m[1], m[3], m[5]
    local at = start + m[4]*side*side
    local columns, span = w/side, side-3
    for tile = 0, count-1 do
        local src = start + byte(data, at)*side*side
        local dst = math.floor(tile/columns)*side*w + (tile%columns)*side
        local a, b = color(data, at+1), color(data, at+4)
        local c, d = color(data, at+7), color(data, at+10)
        for y = 0, side-1 do
            local v = math.clamp((y-1)/span, 0, 1)
            local left, right = a:Lerp(c, v), b:Lerp(d, v)
            for x = 0, side-1 do
                local value = byte(data, src + x)
                if value > 0 then
                    local rgb = left:Lerp(right, math.clamp((x-1)/span, 0, 1)) * (value/255)
                    local packed = math.round(rgb.X) + 256*math.round(rgb.Y) + 65536*math.round(rgb.Z)
                    buffer.writeu32(pixels, (dst+x)*4, 4278190080 + packed)
                end
            end
            src += side
            dst += w
        end
        at += 13
    end
    return at
end

local function texture(self, data, at, m)
    local w, h = m[1], m[2]
    local size = Vector2.new(w, h)
    local image = assert(asset:CreateEditableImage({Size = size}), "No EditableImage memory")
    table.insert(self.maps, image)
    local pixels = buffer.create(w*h*4)
    if m[3] > 0 then
        at = tint(pixels, data, at, m)
    else
        for i = 0, w*h-1 do
            local tone = byte(data, at+i)
            buffer.writeu32(pixels, i*4, 4278190080 + 65793*tone)
        end
        at += w*h
    end
    image:WritePixelsBuffer(Vector2.zero, size, pixels)
    return at
end

local function vector(data, at)
    return Vector3.new(int16(data, at), int16(data, at+2), int16(data, at+4))
end

local function makePart(mesh)
    local options = {CollisionFidelity = Enum.CollisionFidelity.Box, RenderFidelity = Enum.RenderFidelity.Precise}
    local part = asset:CreateMeshPartAsync(Content.fromObject(mesh), options)
    part.CanCollide, part.CanTouch, part.CanQuery = false, false, false
    part.Anchored, part.DoubleSided = true, true
    part.Material = Enum.Material.SmoothPlastic
    return part
end

-- An empty editable mesh reserves a full topology block on clients.
-- Compact smaller immutable layers before building the next one.
local function compact(row, count, tris)
    local mesh = row.mesh
    if tris >= 18000 or count >= 20000 then return mesh end
    local fixed = asset:CreateEditableMeshAsync(Content.fromObject(mesh), {FixedSize = true})
    if not fixed then return mesh end
    if #fixed:GetFaces() ~= tris or #fixed:GetBones() ~= #mesh:GetBones() then
        fixed:Destroy()
        return mesh
    end
    mesh:Destroy()
    row.mesh = fixed
    return fixed
end

local function build(self, data, at, def)
    local count, tris, map = def[1], def[2], def[3]
    assert(count <= 60000 and tris <= 20000, "Invalid plant layer")
    local mesh = assert(asset:CreateEditableMesh(), "No EditableMesh memory")
    local row = {mesh = mesh, center = def[4]}
    table.insert(self.parts, row)
    local support = {}
    local ink = map == 0 or maps[map][3] == 0
    if def[8] then
        support[0] = mesh:AddBone({Name = "Stem", CFrame = CFrame.identity, Virtual = false})
    end
    local ids, colors, normals, uvs = table.create(count), table.create(count), table.create(count), table.create(count)
    local palette, cells, bones, weights = {}, {}, {}, {}
    local step = def[5]
    for i = 1, count do
        local id = mesh:AddVertex(vector(data, at) * step)
        ids[i] = id
        if ink then
            local rgb = buffer.readu32(data, at+6) % 16777216
            if not palette[rgb] then
                local c = Color3.fromRGB(byte(data, at+6), byte(data, at+7), byte(data, at+8))
                palette[rgb] = mesh:AddColor(c, 1)
            end
            colors[i] = palette[rgb]
        end
        local n = Vector3.new(signed(data, at+9), signed(data, at+10), signed(data, at+11))
        normals[i] = mesh:AddNormal(n.Magnitude > 0 and n.Unit or Vector3.yAxis)
        if map > 0 then
            local key = buffer.readu32(data, at+12)
            if not cells[key] then
                local uv = Vector2.new(int16(data, at+12), int16(data, at+14)) / def[6]
                cells[key] = mesh:AddUV(uv)
            end
            uvs[i] = cells[key]
        end
        if def[8] then
            table.clear(bones)
            table.clear(weights)
            for j = 0, 3 do
                local weight = byte(data, at+20+j)
                if weight > 0 then
                    local k = byte(data, at+16+j)
                    if not support[k] then
                        local b = mesh:AddBone({Name = "B" .. k, CFrame = CFrame.identity, Virtual = false})
                        mesh:SetBoneParent(b, support[0])
                        support[k] = b
                    end
                    table.insert(bones, support[k])
                    table.insert(weights, weight/255)
                end
            end
            mesh:SetVertexBones(id, bones)
            mesh:SetVertexBoneWeights(id, weights)
        end
        at += 24
    end
    for i = 1, tris do
        local a, b, c = index(data, at)+1, index(data, at+2)+1, index(data, at+4)+1
        local f = mesh:AddTriangle(ids[a], ids[b], ids[c])
        if ink then mesh:SetFaceColors(f, {colors[a], colors[b], colors[c]}) end
        mesh:SetFaceNormals(f, {normals[a], normals[b], normals[c]})
        if map > 0 then mesh:SetFaceUVs(f, {uvs[a], uvs[b], uvs[c]}) end
        at += 6
    end
    local part = makePart(compact(row, count, tris))
    row.part, row.size = part, part.MeshSize
    part.Name = def[7]
    if map > 0 then
        local content = Content.fromObject(self.maps[map])
        if maps[map][3] > 0 then
            local surface = asset:CreateSurfaceAppearanceAsync({ColorMap = content})
            surface.AlphaMode = Enum.AlphaMode.Transparency
            surface.Parent = part
        else
            part.TextureContent = content
        end
    end
    if not def[8] then return at end
    local stem = Instance.new("Bone")
    stem.Name, stem.Parent = "Stem", part
    for k in pairs(support) do
        if k > 0 then
            local b = Instance.new("Bone")
            b.Name, b.Parent = "B" .. k, stem
            table.insert(self.rig[k], b)
        end
    end
    return at
end
`
