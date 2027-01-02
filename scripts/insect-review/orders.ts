import * as mimics from './mimics.js'
import * as silks from './silks.js'
import * as burrows from './burrows.js'
import * as brooks from './brooks.js'
import * as spinners from './spinners.js'

export const pages={},tracks={}
function group(label,...books){
  const entries=[label]
  for(const book of books){
    Object.assign(pages,book.pages)
    Object.assign(tracks,book.tracks)
    for(const [form,page] of Object.entries<{title:string}>(book.pages))entries.push([page.title,form])
  }
  return entries
}

export const collection=[
  group('Kamuflaż i jedwab',mimics,spinners),
  group('Sztuka lotu',silks),
  group('W ziemi i pod korą',burrows),
  group('Na wodzie i śniegu',brooks)
]
