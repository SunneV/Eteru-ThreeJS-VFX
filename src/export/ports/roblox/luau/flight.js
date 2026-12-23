// Luau: the flight that the editor worked out, unpacked and read at any second.
export const flight=String.raw`--!native
--!optimize 2
-- The flight of the bird: where its body is, how it is turned and how its
-- wings hang on it. All of it was worked out in the editor with the weight of
-- the body and of the wings, 30 times a second, and is only read here.
local Look = require(script.Parent.Look)
local Kit = require(script.Parent.Kit)

local Flight = {}
local HZ, FROM, FRAMES, NODES = Look.hz, Look.from, Look.frames, 24
local M = Look.moments
local alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/"

local function unpackText(text)
	local value = table.create(128, 0)
	for i = 1, 64 do
		value[string.byte(alphabet, i)] = i - 1
	end
	local out = buffer.create(#text // 4 * 3)
	local o = 0
	for i = 1, #text, 4 do
		local a, b, c, d = string.byte(text, i, i + 3)
		local bits = value[a] * 262144 + value[b] * 4096 + value[c] * 64 + value[d]
		buffer.writeu8(out, o, bits // 65536)
		buffer.writeu8(out, o + 1, bits // 256 % 256)
		buffer.writeu8(out, o + 2, bits % 256)
		o += 3
	end
	return out
end

local places, wings, scales

local function load()
	places = table.create(FRAMES)
	local data = unpackText(require(script.Body))
	for i = 0, FRAMES - 1 do
		local o = i * 14
		local function at(k)
			return buffer.readi16(data, o + k * 2)
		end
		places[i + 1] = CFrame.new(at(0) / 512, at(1) / 512, at(2) / 512, at(3) / 32767, at(4) / 32767, at(5) / 32767, at(6) / 32767)
	end
	wings, scales = {}, {}
	for pair = 1, Look.pairs do
		local text = unpackText(require(script:FindFirstChild("Wings" .. pair)))
		local nodes, sizes = table.create(FRAMES * NODES), table.create(FRAMES)
		for i = 0, FRAMES - 1 do
			local o = i * (NODES * 3 + 1) * 2
			for k = 0, NODES - 1 do
				local n = o + k * 6
				-- The first twelve belong to the wing on the left.
				local side = if k < 12 then -1 else 1
				nodes[i * NODES + k + 1] = Vector3.new(
					side * buffer.readi16(text, n) / 1024,
					buffer.readi16(text, n + 2) / 1024,
					buffer.readi16(text, n + 4) / 1024
				)
			end
			sizes[i + 1] = buffer.readi16(text, o + NODES * 6) / 1024
		end
		wings[pair], scales[pair] = nodes, sizes
	end
end

local function column(T)
	local x = math.clamp((T - FROM) * HZ, 0, FRAMES - 1.001)
	local i = math.floor(x)
	return i, x - i
end

-- Metres and turn of the body, from the middle of the circle.
function Flight.body(T)
	if not places then
		load()
	end
	local i, u = column(T)
	return places[i + 1]:Lerp(places[i + 2], u)
end

-- How far it is on its way to the place it strikes, 0 to 1.
function Flight.fallen(T)
	local q = math.clamp((T - M.leaves) / (M.hits - M.leaves), 0, 1) ^ 1.65
	return 3 * (1 - q) * q * q + q * q * q
end

-- The same flight, bent so that it strikes "prey". The body leans into its new
-- way, the wings hang on it and follow.
function Flight.aimed(T, prey)
	local frame = Flight.body(T)
	if T <= M.leaves or prey.Magnitude < 0.01 then
		return frame
	end
	local at = math.min(T, M.hits)
	local along = Flight.fallen(at)
	local old = Flight.body(at).Position - Flight.body(at - 0.04).Position
	local new = old + prey * (along - Flight.fallen(at - 0.04))
	local turn = CFrame.identity
	if old.Magnitude > 1e-3 and new.Magnitude > 1e-3 then
		local axis = old.Unit:Cross(new.Unit)
		if axis.Magnitude > 1e-4 then
			local angle = math.atan2(axis.Magnitude, old.Unit:Dot(new.Unit))
			turn = CFrame.fromAxisAngle(axis.Unit, angle * Kit.smooth(M.leaves, M.leaves + 0.7, at))
		end
	end
	return CFrame.new(frame.Position + prey * along) * turn * frame.Rotation
end

-- Fills "arms" with the six joints of a wing and "reach" with the way from
-- each joint to the end of its feathers. Returns the scale of the pair.
function Flight.wing(pair, side, T, arms, reach)
	local nodes, i, u = wings[pair], column(T)
	local o = i * NODES + (if side < 0 then 0 else 12)
	for j = 1, 6 do
		local a, b = nodes[o + j], nodes[o + NODES + j]
		local arm = a + (b - a) * u
		if arms then
			arms[j] = arm
		end
		if reach then
			local c, d = nodes[o + 6 + j], nodes[o + NODES + 6 + j]
			reach[j] = c + (d - c) * u - arm
		end
	end
	local size = scales[pair]
	return size[i + 1] + (size[i + 2] - size[i + 1]) * u
end

-- What each of the six joints weighs for a place on the arm, 0 to 1.
function Flight.weights(s)
	local g = math.clamp(s, 0, 1) * 5
	local i = math.min(4, math.floor(g))
	local u = g - i
	local a = 0.5 * (-u + 2 * u * u - u * u * u)
	local b = 0.5 * (2 - 5 * u * u + 3 * u * u * u)
	local c = 0.5 * (u + 4 * u * u - 3 * u * u * u)
	local d = 0.5 * (-u * u + u * u * u)
	local before, after = i, i + 3
	if i == 0 then
		b, c, a, before = b + 2 * a, c - a, 0, 1
	end
	if i == 4 then
		c, b, d, after = c + 2 * d, b - d, 0, 6
	end
	return { before, i + 1, i + 2, after, a, b, c, d }
end

function Flight.on(nodes, w)
	return nodes[w[1]] * w[5] + nodes[w[2]] * w[6] + nodes[w[3]] * w[7] + nodes[w[4]] * w[8]
end

return Flight
`
