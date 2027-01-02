// Code shared by the generated Roblox model and the developer's LocalScript.
const fixed=x=>+x.toFixed(6)

export const take=({studs,across,up,seconds,sheets})=>String.raw`-- Call Take.load() before combat. Take.play() also waits if a texture
-- changed, so the first frame always starts on a fully loaded set of sheets.
local ContentProvider = game:GetService("ContentProvider")
local RunService = game:GetService("RunService")

local part = script.Parent
local centre = assert(part:WaitForChild("Centre", 10), "Eteru VFX: missing Centre")
local WIDTH, ACROSS, UP = ${fixed(studs)}, ${fixed(across)}, ${fixed(up)}
local SECONDS, SHEETS = ${fixed(seconds)}, ${sheets}
local step = SECONDS / SHEETS
local emitters = table.create(SHEETS)
local prepared = {}

for i = 1, SHEETS do
	local name = "Sheet" .. i
	emitters[i] = assert(centre:WaitForChild(name, 10), "Eteru VFX: missing " .. name)
end

local Take = {}

local function matches(textures)
	for i, emitter in emitters do
		if emitter.Parent ~= centre or textures[i] ~= emitter.Texture then
			return false
		end
	end
	return true
end

function Take.ready(): boolean
	return matches(prepared)
end

function Take.load(): boolean
	if Take.ready() then
		return true
	end
	local wanted, pending = table.create(SHEETS), {}
	for i, emitter in emitters do
		if emitter.Texture == "" then
			warn("Eteru VFX: set Texture on " .. emitter:GetFullName() .. " to the uploaded image ID. See README.md")
			return false
		end
		wanted[i] = emitter.Texture
		pending[emitter.Texture] = true
	end
	-- PreloadAsync can return normally when one of the files failed.
	local failure
	local function fetched(uri, status)
		if status ~= Enum.AssetFetchStatus.Success then
			failure = uri .. " (" .. status.Name .. ")"
		end
		pending[uri] = nil
	end
	local ok, message = pcall(function()
		ContentProvider:PreloadAsync(emitters, fetched)
		-- A shared or normalised URI may not have its own callback.
		for uri in pending do
			fetched(uri, ContentProvider:GetAssetFetchStatus(uri))
		end
	end)
	if not ok or failure then
		warn("Eteru VFX: could not preload all sheets", failure or message)
		return false
	end
	if not matches(wanted) then
		warn("Eteru VFX: a sheet changed during preload. Call Take.load() again")
		return false
	end
	prepared = wanted
	return true
end

local lastPart, lastRight, lastScale, lastHeight
local function place(scale)
	local camera = workspace.CurrentCamera
	if not camera then
		return
	end
	local frame, right, height = part.CFrame, camera.CFrame.RightVector, part.Size.Y
	if frame == lastPart and right == lastRight and scale == lastScale and height == lastHeight then
		return
	end
	lastPart, lastRight, lastScale, lastHeight = frame, right, scale, height
	local foot = frame.Position - frame.UpVector * (height / 2)
	centre.WorldPosition = foot + (right * ACROSS + Vector3.yAxis * UP) * scale
end

local function hold(moment, scale)
	while os.clock() < moment do
		if not part:IsDescendantOf(workspace) then
			return false
		end
		place(scale)
		RunService.PreRender:Wait()
	end
	return part:IsDescendantOf(workspace)
end

-- Schedule each sheet against the same origin. A late render frame must
-- neither delay later takes nor emit several expired sheets together.
function Take.play(from: number?): number?
	if not Take.load() then
		return nil
	end
	local now = os.clock()
	local start = if from and from <= now and now - from < step then from else now
	local scale = part:GetAttribute("Scale") or 1
	local size = NumberSequence.new(WIDTH / 2 * scale)
	local textures = prepared
	for i, emitter in emitters do
		if not hold(start + (i - 1) * step, scale) then
			return nil
		end
		if emitter.Parent ~= centre or emitter.Texture ~= textures[i] then
			warn("Eteru VFX: a sheet changed during playback. Call Take.load() again")
			return nil
		end
		if os.clock() < start + i * step then
			emitter.Size = size
			place(scale)
			emitter:Emit(1)
		end
	end
	if not hold(start + SECONDS, scale) then
		return nil
	end
	return start + SECONDS
end

return Take
`

export const player=String.raw`-- Remove this client script if you call Take.play() yourself.
local part = script.Parent
local Take = require(assert(part:WaitForChild("Take", 10), "Eteru VFX: missing Take"))
if not Take.load() then
	return
end
local moment
repeat
	moment = Take.play(moment)
	if not moment or not part:GetAttribute("Loop") then
		return
	end
	local pause = part:GetAttribute("Pause") or 0
	if pause > 0 then
		task.wait(pause)
		moment = nil
	end
until not part:GetAttribute("Loop") or not part:IsDescendantOf(workspace)
`
