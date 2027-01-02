// Keep fully opaque faces in the depth pass. Collapse only the faces of
// an invisible group. Precomputed slots prevent edges stretching across it.
export const sampleSource=`local function applyMask(row, stream, index)
    local slots, owners, points = row.slots, row.owners, row.points
    local first, visible = 1, false
    local bit = bit32.lshift(1,index%8)
    local byte = index // 8
    for _,window in ipairs(row.windows) do
        if bit32.band(read8(stream,window.bits+byte), bit) ~= 0 then
            visible = true
            for i = first, window.last do slots[i] = points[owners[i]] end
        else
            for i = first, window.last do slots[i] = Vector3.zero end
        end
        first = window.last + 1
    end
    return visible
end

local function origin(stream,at)
    local p = Vector3.new(float(stream,at),float(stream,at+4),float(stream,at+8))
    return (p - CENTER) / EXTENT, float(stream,at+12) / EXTENT
end

local function sample(self, index, fraction)
    -- Only blend adjacent valid positions. A particle that has just been
    -- born, a hidden face or a discontinuous jump must travel no distance.
    local t = fraction or 0
    local other = index + (t < 0 and -1 or 1)
    if other < 0 or other >= N or math.abs(t) < .025 then t = 0 end
    if self.index == index and self.t == t then return end
    self.index, self.t = index, t
    local stream = self.stream
    local offset = PREFIX - 4*N
    local start = read32(stream,offset + 4*index)
    local base, step = origin(stream,start)
    local pos = start + 16
    local target, unit, nextPos
    if t ~= 0 then
        local dest = read32(stream,offset + 4*other)
        target, unit = origin(stream,dest)
        nextPos = dest + 16
    end
    local direction = t < 0 and 4 or 2
    t = math.abs(t)
    for _, row in ipairs(self.parts) do
        local mesh, colors, last = row.mesh, row.colors, row.last
        local points, ink = row.points, row.ink
        local first, dirty, visible, opacity = 1, false, false, nil
        for _, range in ipairs(row.motion) do
            local flags = read8(stream,range.bits+index)
            if flags ~= 0 then
                local blend = t > 0 and bit32.band(flags,direction) ~= 0
                local shift = blend and (nextPos - pos) or 0
                visible = true
                range.live = true
                for i = first, range.last do
                    local value = read32(stream,pos+6)
                    local point = base + Vector3.new(read16(stream,pos),read16(stream,pos+2),read16(stream,pos+4)) * step
                    if blend then
                        local j = pos + shift
                        local nextPoint = target + Vector3.new(read16(stream,j),read16(stream,j+2),read16(stream,j+4)) * unit
                        point += (nextPoint - point)*t
                    end
                    points[i] = point
                    if row.fade and not opacity and value >= 16777216 then opacity = value // 16777216 end
                    if value ~= last[i] then
                        if not last[i] or value % 16777216 ~= last[i] % 16777216 then
                            ink[i] = Color3.fromRGB(read8(stream,pos+6),read8(stream,pos+7),read8(stream,pos+8))
                            dirty = true
                        end
                        if not row.slots then
                            local alpha = read8(stream,pos+9)
                            if not last[i] or alpha ~= last[i] // 16777216 then mesh:SetColorAlpha(colors[i],alpha/255) end
                        end
                        last[i] = value
                    end
                    pos += 10
                end
            elseif range.live then
                -- No face crosses a range boundary. Fold the entire island
                -- once and leave dormant vertices untouched on later frames.
                for i = first, range.last do points[i] = Vector3.zero end
                range.live = false
            end
            if nextPos and read8(stream,range.bits+other) ~= 0 then
                nextPos += 10*(range.last-first+1)
            end
            first = range.last + 1
        end
        if row.slots and visible then visible = applyMask(row,stream,index) end
        if opacity and row.opacity ~= opacity then
            row.opacity = opacity
            row.part.Transparency = 1 - opacity/255
        end
        if dirty then mesh:BatchSetValues(colors,ink) end
        if visible then mesh:BatchSetValues(row.ids,row.slots or points) end
        row.visible = visible
    end
end
`
