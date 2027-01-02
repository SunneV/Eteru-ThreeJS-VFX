// Luau: the few shapes that everything of a native Roblox effect is drawn
// with. A Beam carries one of the pictures of the package; without them the
// same shapes are drawn in plain colours, so it runs before any upload.
export const kit=String.raw`--!native
--!optimize 2
-- Shapes of light drawn with Beams. Every strand is one Bezier curve between
-- two attachments, made when it is shown for the first time.
local Pictures = require(script.Parent.Pictures)
local Kit = {}

-- "rich" is true when every picture was uploaded and has its id.
local addresses = {}
Kit.rich, Kit.addresses = true, {}
for name, id in Pictures do
	local text = if type(id) == "number" then string.format("%.0f", id) else id
	if string.match(text, "^%d+$") then
		text = if tonumber(text) > 0 then "rbxassetid://" .. text else ""
	end
	if text == "" then
		Kit.rich = false
	end
	addresses[name] = text
	table.insert(Kit.addresses, text)
end

local X, Y = Vector3.xAxis, Vector3.yAxis

function Kit.smooth(a, b, x)
	local u = math.clamp((x - a) / (b - a), 0, 1)
	return u * u * (3 - 2 * u)
end

function Kit.mix(a, b, u)
	return a + (b - a) * u
end

-- Smooth wandering of flames and ribbons.
function Kit.wander(turn, id)
	local w = turn * 2 * math.pi
	local x, y, z = id * 1.71, id * 2.93 + 1.7, id * 4.17 + 4.1
	return Vector3.new(
		0.56 * math.sin(w + x * 6.1) + 0.29 * math.sin(2 * w + y * 7.7),
		0.56 * math.sin(w + y * 6.1) + 0.29 * math.sin(z * 7.7 - 3 * w),
		0.56 * math.sin(z * 6.1 - w) + 0.29 * math.sin(2 * w + x * 7.7)
	)
end

local function sequence(points, convert)
	local keys = table.create(#points)
	for i, point in points do
		keys[i] = convert(point)
	end
	return keys
end

function Kit.colors(...)
	local list = { ... }
	local last = #list - 1
	local keys = table.create(#list)
	for i, color in list do
		keys[i] = ColorSequenceKeypoint.new((i - 1) / last, color)
	end
	return ColorSequence.new(keys)
end

function Kit.numbers(points)
	return NumberSequence.new(sequence(points, function(point)
		return NumberSequenceKeypoint.new(point[1], point[2])
	end))
end

function Kit.address(name)
	return addresses[name]
end

local whole, plain = { { 0, 1 }, { 1, 1 } }, ColorSequence.new(Color3.new(1, 1, 1))

-- How a group of strands looks. alpha: { {place, opacity}, ... } along it.
-- picture: what it carries, once along the strand or every "tile" studs, and
-- "run" pictures a second from its foot to its end. foot, tip: how much wider
-- than its shape the picture is.
function Kit.look(options)
	local steps = options.steps or 10
	local fades = table.create(steps)
	for step = 1, steps do
		fades[step] = NumberSequence.new(sequence(options.alpha or whole, function(point)
			return NumberSequenceKeypoint.new(point[1], 1 - point[2] * step / steps)
		end))
	end
	local picture = Kit.rich and options.picture and addresses[options.picture] or nil
	return {
		steps = steps,
		picture = picture,
		tile = options.tile,
		times = options.times or 1,
		run = options.run or 0,
		foot = picture and options.foot or 1,
		tip = picture and options.tip or 1,
		color = options.color or plain,
		fades = fades,
		emission = options.emission or 1,
		segments = options.segments or 8,
		front = options.front or 0,
		power = options.power or 1,
	}
end

-- A CFrame whose RightVector points along the curve, as a Beam reads it.
local function aimed(at, way)
	local side = way:Cross(math.abs(way.Y) > 0.99 and X or Y).Unit
	return CFrame.fromMatrix(at, way, side:Cross(way), side)
end

local strands = 0
function Kit.strand(part, look, front)
	strands += 1
	return { id = strands, part = part, look = look, front = look.front + (front or 0), shown = false, step = 0, power = 0 }
end

local function make(strand, from)
	local look, part = strand.look, strand.part
	local beam = Instance.new("Beam")
	beam.FaceCamera = true
	beam.LightInfluence = 0
	beam.LightEmission = look.emission
	beam.Segments = look.segments
	beam.ZOffset = strand.front
	beam.Color = look.color
	beam.Enabled = false
	if look.picture then
		beam.Texture = look.picture
		beam.TextureMode = if look.tile then Enum.TextureMode.Wrap else Enum.TextureMode.Stretch
		beam.TextureLength = look.tile or look.times
		beam.TextureSpeed = look.run
		if look.run ~= 0 then
			-- No two flames burn in step.
			beam:SetTextureOffset(strand.id * 0.618 % 1)
		end
	end
	if not from then
		from = Instance.new("Attachment")
		from.Parent = part
	end
	local to = Instance.new("Attachment")
	to.Parent = part
	beam.Attachment0, beam.Attachment1 = from, to
	beam.Parent = part
	strand.beam, strand.from, strand.to = beam, from, to
end

-- Makes the beam of a strand before it is needed.
function Kit.prepare(strand)
	if not strand.beam then
		make(strand)
	end
end

function Kit.hide(strand)
	if strand.shown then
		strand.shown = false
		strand.beam.Enabled = false
	end
end

local function show(strand, opacity, power)
	local beam = strand.beam
	local steps = strand.look.steps
	local step = math.clamp(math.ceil(opacity * steps - 0.5), 1, steps)
	if step ~= strand.step then
		strand.step = step
		beam.Transparency = strand.look.fades[step]
	end
	local bright = math.round((power or 1) * strand.look.power * 12) / 12
	if bright ~= strand.power then
		strand.power = bright
		beam.Brightness = bright
	end
	if not strand.shown then
		strand.shown = true
		beam.Enabled = true
	end
end

function Kit.tint(strand, color)
	if strand.beam and strand.color ~= color then
		strand.color = color
		strand.beam.Color = color
	end
end

-- One curve from its four points of control.
function Kit.curve(strand, p0, p1, p2, p3, wide0, wide1, opacity, power)
	if opacity <= 0.04 then
		return Kit.hide(strand)
	end
	local a, b = p1 - p0, p3 - p2
	local m, n = a.Magnitude, b.Magnitude
	if m < 1e-3 or n < 1e-3 then
		return Kit.hide(strand)
	end
	if not strand.beam then
		make(strand)
	end
	local beam, look = strand.beam, strand.look
	strand.from.CFrame = aimed(p0, a / m)
	strand.to.CFrame = aimed(p3, b / n)
	beam.CurveSize0, beam.CurveSize1 = m, n
	beam.Width0, beam.Width1 = wide0 * look.foot, wide1 * look.tip
	show(strand, opacity, power)
end

-- One curve through four places, a third of the way apart.
function Kit.through(strand, a, b, c, d, wide0, wide1, opacity, power)
	Kit.curve(strand, a, (b * 18 - a * 5 - c * 9 + d * 2) / 6, (a * 2 - b * 9 + c * 18 - d * 5) / 6, d, wide0, wide1, opacity, power)
end

-- A square picture that faces the eye: right and up span it, "half" is half
-- its side.
function Kit.card(strand, middle, right, up, half, turn, opacity, power)
	if opacity <= 0.04 then
		return Kit.hide(strand)
	end
	local way = up * math.cos(turn) - right * math.sin(turn)
	local from, to = middle - way * half, middle + way * half
	Kit.curve(strand, from, from:Lerp(to, 0.33), from:Lerp(to, 0.67), to, half * 2, half * 2, opacity, power)
end

-- The same, flat on the ground.
function Kit.lay(strand, middle, half, turn, opacity, power)
	if opacity <= 0.04 then
		return Kit.hide(strand)
	end
	if not strand.beam then
		make(strand)
		strand.beam.FaceCamera = false
	end
	local way, across = Vector3.new(math.sin(turn), 0, math.cos(turn)), Vector3.new(math.cos(turn), 0, -math.sin(turn))
	local frame = CFrame.fromMatrix(Vector3.zero, way, across, way:Cross(across))
	strand.from.CFrame, strand.to.CFrame = frame + (middle - way * half), frame + (middle + way * half)
	local beam = strand.beam
	beam.Width0, beam.Width1 = half * 2, half * 2
	show(strand, opacity, power)
end

-- A leaf: narrow at its foot, widest at two fifths, a point at its end. Two
-- beams share the attachment in the middle. With pictures it is one beam that
-- carries "sheet".
function Kit.leaf(part, foot, tip, front, sheet)
	if Kit.rich and sheet then
		return { one = Kit.strand(part, sheet, front) }
	end
	return { low = Kit.strand(part, foot, front), high = Kit.strand(part, tip, front), shown = false }
end

function Kit.hideLeaf(leaf)
	if leaf.one then
		return Kit.hide(leaf.one)
	end
	Kit.hide(leaf.low)
	Kit.hide(leaf.high)
end

function Kit.tintLeaf(leaf, low, high)
	if leaf.one then
		return Kit.tint(leaf.one, high)
	end
	Kit.tint(leaf.low, low)
	Kit.tint(leaf.high, high)
end

function Kit.drawLeaf(leaf, p0, p1, p2, p3, wide, opacity, power, foot)
	local one = leaf.one
	if one then
		return Kit.curve(one, p0, p1, p2, p3, wide, wide, opacity, power)
	end
	if opacity <= 0.04 then
		return Kit.hideLeaf(leaf)
	end
	local low, high = leaf.low, leaf.high
	-- Cut the curve at two fifths.
	local a, b, c = p0:Lerp(p1, 0.4), p1:Lerp(p2, 0.4), p2:Lerp(p3, 0.4)
	local d, e = a:Lerp(b, 0.4), b:Lerp(c, 0.4)
	local middle = d:Lerp(e, 0.4)
	Kit.curve(low, p0, a, d, middle, wide * (foot or 0.4), wide, opacity, power)
	if not low.shown then
		return Kit.hide(high)
	end
	if not high.beam then
		make(high, low.to)
	end
	local last = p3 - c
	local n = last.Magnitude
	if n < 1e-3 then
		return Kit.hide(high)
	end
	local beam = high.beam
	high.to.CFrame = aimed(p3, last / n)
	beam.CurveSize0, beam.CurveSize1 = (e - middle).Magnitude, n
	beam.Width0, beam.Width1 = wide, wide * 0.04
	show(high, opacity, power)
end

function Kit.leafThrough(leaf, a, b, c, d, wide, opacity, power, foot)
	Kit.drawLeaf(leaf, a, (b * 18 - a * 5 - c * 9 + d * 2) / 6, (a * 2 - b * 9 + c * 18 - d * 5) / 6, d, wide, opacity, power, foot)
end

-- A flat circle out of arcs. open: how much of it is drawn, from 0 to 1.
function Kit.ring(part, count, look)
	local arcs = table.create(count)
	for i = 1, count do
		arcs[i] = Kit.strand(part, look)
	end
	return arcs
end

function Kit.hideAll(strands)
	for _, strand in strands do
		Kit.hide(strand)
	end
end

function Kit.drawRing(arcs, middle, radius, wide, opacity, power, turn, open, right, up)
	local count = #arcs
	right, up = right or X, up or Vector3.zAxis
	local each = 2 * math.pi / count
	for i, arc in arcs do
		local a = (turn or 0) + (i - 1) * each
		local part = math.clamp((open or 1) * count - (i - 1), 0, 1)
		local b = a + each * part
		local reach = 4 / 3 * math.tan((b - a) / 4) * radius
		local ca, sa, cb, sb = math.cos(a), math.sin(a), math.cos(b), math.sin(b)
		local p0 = middle + right * (ca * radius) + up * (sa * radius)
		local p3 = middle + right * (cb * radius) + up * (sb * radius)
		Kit.curve(arc, p0, p0 + (up * ca - right * sa) * reach, p3 - (up * cb - right * sb) * reach, p3, wide, wide, part > 0.02 and opacity or 0, power)
	end
end

-- An invisible part that carries attachments and particles.
function Kit.anchor(name, frame, parent, size)
	local part = Instance.new("Part")
	part.Name = name
	part.Anchored = true
	part.CanCollide = false
	part.CanQuery = false
	part.CanTouch = false
	part.CastShadow = false
	part.Transparency = 1
	part.Size = size or Vector3.one
	part.CFrame = frame
	part.Parent = parent
	return part
end

function Kit.ball(name, color, parent)
	local part = Kit.anchor(name, CFrame.identity, parent)
	part.Shape = Enum.PartType.Ball
	part.Material = Enum.Material.Neon
	part.Color = color
	return part
end

-- Particles with the texture that every ParticleEmitter starts with.
function Kit.emitter(parent, options)
	local emitter = Instance.new("ParticleEmitter")
	emitter.Enabled = false
	emitter.LightInfluence = 0
	emitter.LightEmission = 1
	emitter.Rate = 0
	for name, value in options do
		emitter[name] = value
	end
	emitter.Parent = parent
	return emitter
end

return Kit
`
